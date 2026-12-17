#!/usr/bin/env node
/**
 * vapor-ui H5 demo 构建
 *
 * 用途：调用 HBuilderX CLI 发行 Web，并把产物「完整覆盖」到 docs/public/demo：
 *   - 构建前删除 unpackage/dist/build/web，避免 HBuilderX 复用旧产物；
 *   - 复制前删除 docs/public/demo，避免多次构建累积不同 hash 的旧文件；
 *   - 复制后执行完整性检查，发现 assets/ 残留或 index.html 缺失引用直接失败。
 *
 * 用法：
 *   node tools/build-demo.mjs
 *   node tools/build-demo.mjs --from-build          （跳过发行，直接同步已有产物）
 *   HBUILDERX_HOME=/path/to/HBuilderX node tools/build-demo.mjs
 *   HBUILDERX_CLI=/path/to/cli node tools/build-demo.mjs
 *
 * 环境变量：
 *   HBUILDERX_HOME       HBuilderX 安装目录（目录下含 cli / cli.exe）
 *   HBUILDERX_CLI        cli / cli.exe 的完整路径（优先级最高）
 *   HBUILDERX_USERNAME   HBuilderX 账号（可选；部分 CLI 版本的 publish 需要登录）
 *   HBUILDERX_PASSWORD   HBuilderX 密码（可选）
 *   DEMO_OUT_DIR         输出目录（默认 docs/public/demo）
 *   DEMO_FROM_BUILD      =1 时等同于 --from-build
 *
 * 退出码：0 = 构建并覆盖成功；1 = 查找 CLI、启动、构建或完整性检查失败。
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkDemoDir } from './demo-integrity.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD_DIR = path.join(ROOT, 'unpackage', 'dist', 'build', 'web');
const OUT_DIR = path.resolve(ROOT, process.env.DEMO_OUT_DIR || 'docs/public/demo');
const CLI_NAME = process.platform === 'win32' ? 'cli.exe' : 'cli';
const BUILD_TIMEOUT = 15 * 60 * 1000;
/* 跳过 HBuilderX 发行，直接同步现有 unpackage/dist/build/web（本地已手动发行时用） */
const FROM_BUILD = process.argv.includes('--from-build') || process.env.DEMO_FROM_BUILD === '1';

function log(message) {
	console.log(`[demo] ${message}`);
}

function fail(message) {
	console.error(`\n❌ ${message}\n`);
	process.exit(1);
}

function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function isFile(file) {
	try {
		return fs.statSync(file).isFile();
	} catch {
		return false;
	}
}

/** 在 PATH 中查找 cli */
function findInPath(name) {
	const finder = process.platform === 'win32' ? 'where' : 'which';
	const result = spawnSync(finder, [name], { encoding: 'utf8', windowsHide: true });
	if (result.status !== 0) return null;
	const first = (result.stdout || '')
		.split(/\r?\n/)
		.map((line) => line.trim())
		.find(Boolean);
	return first && isFile(first) ? first : null;
}

/** 查找 HBuilderX CLI */
function findCli() {
	if (process.env.HBUILDERX_CLI) {
		const cli = path.resolve(process.env.HBUILDERX_CLI);
		if (!isFile(cli)) fail(`HBUILDERX_CLI 指向的文件不存在: ${cli}`);
		return cli;
	}

	if (process.env.HBUILDERX_HOME) {
		const home = path.resolve(process.env.HBUILDERX_HOME);
		const candidates = [path.join(home, CLI_NAME), path.join(home, 'HBuilderX', CLI_NAME)];
		const found = candidates.find(isFile);
		if (!found) {
			fail(
				`在 HBUILDERX_HOME 下未找到 ${CLI_NAME}: ${home}\n` +
					`请确认目录结构，或改用 HBUILDERX_CLI 指定完整路径。`
			);
		}
		return found;
	}

	const fromPath = findInPath(CLI_NAME);
	if (fromPath) return fromPath;

	const candidates = [];
	if (process.platform === 'win32') {
		candidates.push(
			'C:\\Program Files\\HBuilderX\\cli.exe',
			'C:\\HBuilderX\\cli.exe',
			'D:\\HBuilderX\\cli.exe',
			'E:\\HBuilderX\\cli.exe'
		);
		/* 兼容 D:\HBuilderX.5.07.xxx\HBuilderX\cli.exe 这种带版本号的目录 */
		for (const drive of ['C:\\', 'D:\\', 'E:\\', 'F:\\']) {
			let entries;
			try {
				entries = fs.readdirSync(drive, { withFileTypes: true });
			} catch {
				continue;
			}
			for (const entry of entries) {
				if (!entry.isDirectory() || !/^HBuilderX/i.test(entry.name)) continue;
				candidates.push(path.join(drive, entry.name, 'HBuilderX', 'cli.exe'));
				candidates.push(path.join(drive, entry.name, 'cli.exe'));
			}
		}
	} else if (process.platform === 'darwin') {
		candidates.push('/Applications/HBuilderX.app/Contents/MacOS/cli');
	} else {
		candidates.push('/opt/HBuilderX/cli', path.join(os.homedir(), 'HBuilderX', 'cli'));
	}

	const found = candidates.find(isFile);
	if (found) return found;

	fail(
		'未找到 HBuilderX CLI。\n' +
			'本地开发请设置 HBUILDERX_HOME（HBuilderX 安装目录）或 HBUILDERX_CLI（cli 完整路径）。\n' +
			'CI 请参考 .github/workflows/deploy-docs.yml 中的 Linux CLI 安装步骤。'
	);
}

/** 执行 CLI，可选允许失败 */
function runCli(cli, args, options = {}) {
	const { cwd = ROOT, timeout = 60_000, allowFail = false, quiet = false } = options;

	if (!quiet) log(`$ ${path.basename(cli)} ${args.join(' ')}`);
	const result = spawnSync(cli, args, {
		cwd,
		encoding: 'utf8',
		timeout,
		windowsHide: true,
		maxBuffer: 32 * 1024 * 1024,
		env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' }
	});

	const output = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
	if (output && !quiet) console.log(output);

	if (result.error) {
		if (allowFail) return result;
		fail(`执行 ${path.basename(cli)} 失败: ${result.error.message}`);
	}
	if ((result.status !== 0 || result.signal != null) && !allowFail) {
		const reason = result.signal != null ? `信号 ${result.signal}` : `退出码 ${result.status}`;
		fail(`命令异常结束（${reason}）: ${path.basename(cli)} ${args.join(' ')}`);
	}
	return result;
}

function serverReady(cli) {
	const result = runCli(cli, ['project', 'list'], {
		timeout: 15_000,
		allowFail: true,
		quiet: true
	});
	return result.status === 0;
}

/**
 * 后台启动 HBuilderX 本体。
 * Linux 下的 `cli open` 会拉起图形界面，直接 spawnSync 可能一直阻塞，
 * 因此用 detached + unref 启动，再由 ensureServer 轮询服务是否就绪。
 */
function openIde(cli) {
	try {
		const child = spawn(cli, ['open'], {
			cwd: path.dirname(cli),
			detached: true,
			stdio: 'ignore',
			windowsHide: true,
			env: process.env
		});
		child.unref();
	} catch {
		/* 启动失败交给后续轮询判断 */
	}
}

/** 确保 HBuilderX 服务已启动（Linux CLI 需要先 cli open） */
async function ensureServer(cli) {
	if (serverReady(cli)) return;

	log('HBuilderX 未运行，正在启动...');
	openIde(cli);

	const timeout = Number(process.env.HBUILDERX_START_TIMEOUT || 180_000);
	const deadline = Date.now() + timeout;
	while (Date.now() < deadline) {
		await sleep(2000);
		if (serverReady(cli)) {
			log('HBuilderX 已启动');
			return;
		}
	}

	fail(
		'HBuilderX 启动超时。\n' +
			'Linux CI 请确认已安装 xvfb 并通过 xvfb-run 提供虚拟显示，同时具备 HBuilderX 运行所需的系统库。'
	);
}

/** 部分 CLI 版本的 publish 需要登录 */
function loginIfConfigured(cli) {
	const username = process.env.HBUILDERX_USERNAME;
	const password = process.env.HBUILDERX_PASSWORD;
	if (!username || !password) return;

	log('正在登录 HBuilderX...');
	const result = runCli(cli, ['user', 'login', '--username', username, '--password', password], {
		timeout: 90_000,
		allowFail: true,
		quiet: true
	});
	const output = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
	if (result.status !== 0 || /登录失败|login failed|失败/i.test(output)) {
		fail(
			'HBuilderX 登录失败。\n' +
				'请检查 HBUILDERX_USERNAME / HBUILDERX_PASSWORD；也可以先在本地 HBuilderX 图形界面登录后重试。'
		);
	}
	log('HBuilderX 登录成功');
}

/** 判断当前 CLI 是否支持 `publish web` 写法 */
function supportsPublishWeb(cli) {
	const result = runCli(cli, ['publish', 'web', '--help'], {
		timeout: 30_000,
		allowFail: true,
		quiet: true
	});
	const help = `${result.stdout || ''}\n${result.stderr || ''}`;
	return result.status === 0 && /publish\s+web|发行到\s*Web|publish-h5/i.test(help);
}

function publish(cli) {
	/* 先清掉上一次 Web 产物，确保后面的 mtime 校验能识别「本次是否真的构建」 */
	fs.rmSync(BUILD_DIR, { recursive: true, force: true });

	const startedAt = Date.now();
	if (supportsPublishWeb(cli)) {
		runCli(cli, ['publish', 'web', '--project', ROOT], {
			timeout: BUILD_TIMEOUT
		});
	} else {
		runCli(cli, ['publish', '--platform', 'h5', '--project', ROOT], {
			timeout: BUILD_TIMEOUT
		});
	}

	const indexHtml = path.join(BUILD_DIR, 'index.html');
	if (!isFile(indexHtml)) {
		fail(
			`构建未生成 index.html: ${indexHtml}\n` +
				'如果日志中出现「需要先登录」，请在 CI Secrets 中配置 HBUILDERX_USERNAME / HBUILDERX_PASSWORD。'
		);
	}

	const mtime = fs.statSync(indexHtml).mtimeMs;
	if (mtime < startedAt - 10_000) {
		fail(
			`index.html 不是本次构建生成的（mtime=${new Date(mtime).toISOString()}）。\n` +
				'HBuilderX 可能在未登录或未启动时直接返回成功但没有重新编译。'
		);
	}
}

/**
 * 静默删除：清理失败（目录被 HBuilderX / 文件监视器占用、回收站不可用等）不影响构建结果。
 * 临时目录一律放在 unpackage 下，万一删不掉也不会混进 docs/public 被发布出去。
 */
function rmQuiet(target, label = '') {
	try {
		fs.rmSync(target, { recursive: true, force: true });
		return true;
	} catch (error) {
		console.warn(`⚠️  清理失败${label ? ` (${label})` : ''}: ${target}\n   ${error.message}`);
		return false;
	}
}

/** 临时目录统一放在 unpackage 下，避免残留文件被当成静态资源发布 */
function tempDir(name) {
	const dir = path.join(ROOT, 'unpackage', name);
	fs.mkdirSync(path.dirname(dir), { recursive: true });
	return dir;
}

/** 把构建产物复制到临时目录，验证通过后再整体替换，失败时保留旧 demo */
function stageOutput() {
	const tmp = tempDir(`demo-stage-${process.pid}`);
	rmQuiet(tmp, 'stale stage');
	fs.mkdirSync(tmp, { recursive: true });
	/* 逐文件复制，规避 Windows Node 22.18 上 fs.cpSync 在含中文路径下触发 0xC0000409 崩溃 */
	for (const rel of walkFiles(BUILD_DIR)) {
		const from = path.join(BUILD_DIR, rel);
		const to = path.join(tmp, rel);
		fs.mkdirSync(path.dirname(to), { recursive: true });
		fs.copyFileSync(from, to);
	}
	return tmp;
}

/** 校验目录并返回文件数 / 字节数；不通过则抛错 */
function verifyOutput(dir) {
	const report = checkDemoDir(dir);
	for (const warning of report.warnings) console.warn(`⚠️  ${warning}`);
	if (report.errors.length > 0) {
		const detail = report.errors.map((error) => `   ${error}`).join('\n');
		throw new Error(`demo 产物完整性检查失败: ${dir}\n${detail}`);
	}

	let bytes = 0;
	for (const rel of report.files) {
		bytes += fs.statSync(path.join(dir, rel)).size;
	}
	return { count: report.files.length, bytes };
}

/** 递归列出目录下所有文件的相对路径（统一用 / 分隔） */
function walkFiles(dir, base = dir, out = []) {
	if (!fs.existsSync(dir)) return out;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const abs = path.join(dir, entry.name);
		if (entry.isDirectory()) walkFiles(abs, base, out);
		else if (entry.isFile()) out.push(path.relative(base, abs).split(path.sep).join('/'));
	}
	return out;
}

/**
 * 按文件把 src 同步到 dest：删除 dest 中多余的文件、复制 src 全部文件。
 *
 * 不重命名 / 删除 dest 目录本身——HBuilderX「运行到浏览器」与文件监视器会持有
 * docs/public/demo 目录句柄，Windows 上 rename/rmdir 目录会 EPERM，而删除其中的文件不受影响。
 */
function syncDirContents(src, dest) {
	fs.mkdirSync(dest, { recursive: true });
	const srcFiles = new Set(walkFiles(src));
	for (const rel of walkFiles(dest)) {
		if (!srcFiles.has(rel)) fs.rmSync(path.join(dest, rel), { force: true });
	}
	for (const rel of srcFiles) {
		const from = path.join(src, rel);
		const to = path.join(dest, rel);
		fs.mkdirSync(path.dirname(to), { recursive: true });
		fs.copyFileSync(from, to);
	}
	rmQuiet(src, 'stage');
}

/** 自底向上删除空目录（被占用时跳过，不影响构建结果） */
function removeEmptyDirs(dir) {
	let entries;
	try {
		entries = fs.readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		if (entry.isDirectory()) removeEmptyDirs(path.join(dir, entry.name));
	}
	try {
		if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
	} catch {
		/* 目录被占用时跳过 */
	}
}

/**
 * 覆盖输出目录。优先原子 rename 替换；目录被占用（HBuilderX 预览 / fs 监视器）
 * 时退化为按文件同步，产物始终与「校验通过的临时目录」一致。
 */
function swapOutput(tmp) {
	const backup = tempDir(`demo-bak-${process.pid}`);
	rmQuiet(backup, 'stale backup');
	try {
		if (fs.existsSync(OUT_DIR)) fs.renameSync(OUT_DIR, backup);
		fs.renameSync(tmp, OUT_DIR);
		rmQuiet(backup, 'backup');
		return;
	} catch {
		/* rename 被占用：回滚已移动的 backup，再按文件同步（不改动目录句柄本身） */
		try {
			if (fs.existsSync(backup) && !fs.existsSync(OUT_DIR)) fs.renameSync(backup, OUT_DIR);
		} catch {
			/* ignore */
		}
		syncDirContents(tmp, OUT_DIR);
		removeEmptyDirs(OUT_DIR);
	}
}

/** 校验产物 → 覆盖输出目录 → 打印结果 */
function publishToDemo() {
	log('校验产物并覆盖旧 demo...');
	const tmp = stageOutput();
	try {
		const { count, bytes } = verifyOutput(tmp);
		swapOutput(tmp);
		log(
			`完成: ${count} 个文件，${(bytes / 1024 / 1024).toFixed(2)} MB，` +
				`已覆盖 ${path.relative(ROOT, OUT_DIR).split(path.sep).join('/')}`
		);
	} finally {
		/* 成功时 tmp 已被 rename 走；失败时清理临时目录，旧 demo 保持不变。
		   清理失败只告警——目录落在 unpackage 下，不会污染 docs/public。 */
		rmQuiet(tmp, 'stage');
	}
}

async function main() {
	/* 已自行发行过 Web：不碰 HBuilderX，只做「校验 + 覆盖」 */
	if (FROM_BUILD) {
		log('--from-build：跳过发行，直接同步已构建的 Web 产物');
		const indexHtml = path.join(BUILD_DIR, 'index.html');
		if (!isFile(indexHtml)) {
			fail(
				`未找到已构建的产物: ${indexHtml}\n` +
					'请先在 HBuilderX 中「发行 → 网站-PC Web」，或不加 --from-build 让脚本自行构建。'
			);
		}
		log(`产物时间: ${new Date(fs.statSync(indexHtml).mtimeMs).toLocaleString()}`);
		publishToDemo();
		return;
	}

	const cli = findCli();
	log(`使用 HBuilderX CLI: ${cli}`);

	const version = runCli(cli, ['--version'], { timeout: 30_000, allowFail: true, quiet: true });
	const versionText = [version.stdout, version.stderr].filter(Boolean).join(' ').trim();
	if (versionText) log(versionText.split(/\r?\n/)[0]);

	await ensureServer(cli);
	loginIfConfigured(cli);

	log('打开项目...');
	runCli(cli, ['project', 'open', '--path', ROOT], {
		timeout: 60_000,
		allowFail: true
	});

	log('开始发行 Web...');
	publish(cli);

	publishToDemo();
}

main().catch((error) => {
	fail(error && error.stack ? error.stack : String(error));
});
