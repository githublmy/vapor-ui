/**
 * 把 .trae/skills/vapor-ui 打包成 docs/public/skills/vapor-ui.zip
 *
 * 不依赖第三方库，用 Node 内置 zlib 手写 ZIP，保证 Windows / Linux / macOS 行为一致。
 * 用法：node tools/pack-skill.mjs
 */
import { createHash } from 'node:crypto'
import { deflateRawSync } from 'node:zlib'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = join(root, '.trae', 'skills', 'vapor-ui')
const outputFile = join(root, 'docs', 'public', 'skills', 'vapor-ui.zip')
const zipRoot = 'vapor-ui'

/** CRC32 查表 */
const crcTable = new Uint32Array(256)
for (let i = 0; i < 256; i++) {
  let value = i
  for (let bit = 0; bit < 8; bit++) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  }
  crcTable[i] = value >>> 0
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

/** 递归收集文件，返回相对 sourceDir 的 POSIX 路径 */
function walk(dir) {
  const files = []
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      files.push(...walk(full))
    } else if (stat.isFile()) {
      files.push(relative(sourceDir, full).split('\\').join('/'))
    }
  }
  return files
}

/** 固定时间戳（2026-01-01 00:00:00），让重复打包产物保持一致 */
const DOS_TIME = 0
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1

function localHeader(name, data, compressed, crc) {
  const header = Buffer.alloc(30)
  header.writeUInt32LE(0x04034b50, 0)
  header.writeUInt16LE(20, 4) // version needed
  header.writeUInt16LE(0x0800, 6) // UTF-8 flag
  header.writeUInt16LE(8, 8) // deflate
  header.writeUInt16LE(DOS_TIME, 10)
  header.writeUInt16LE(DOS_DATE, 12)
  header.writeUInt32LE(crc, 14)
  header.writeUInt32LE(compressed.length, 18)
  header.writeUInt32LE(data.length, 22)
  header.writeUInt16LE(Buffer.byteLength(name), 26)
  header.writeUInt16LE(0, 28)
  return Buffer.concat([header, Buffer.from(name, 'utf8'), compressed])
}

function centralHeader(name, data, compressed, crc, offset) {
  const header = Buffer.alloc(46)
  header.writeUInt32LE(0x02014b50, 0)
  header.writeUInt16LE(20, 4) // version made by
  header.writeUInt16LE(20, 6) // version needed
  header.writeUInt16LE(0x0800, 8) // UTF-8 flag
  header.writeUInt16LE(8, 10) // deflate
  header.writeUInt16LE(DOS_TIME, 12)
  header.writeUInt16LE(DOS_DATE, 14)
  header.writeUInt32LE(crc, 16)
  header.writeUInt32LE(compressed.length, 20)
  header.writeUInt32LE(data.length, 24)
  header.writeUInt16LE(Buffer.byteLength(name), 28)
  header.writeUInt16LE(0, 30) // extra
  header.writeUInt16LE(0, 32) // comment
  header.writeUInt16LE(0, 34) // disk
  header.writeUInt16LE(0, 36) // internal attrs
  header.writeUInt32LE(0, 38) // external attrs
  header.writeUInt32LE(offset, 42)
  return Buffer.concat([header, Buffer.from(name, 'utf8')])
}

const files = walk(sourceDir)
if (files.length === 0) {
  throw new Error(`skill 目录为空：${sourceDir}`)
}

const locals = []
const centrals = []
let offset = 0

for (const relativePath of files) {
  const name = `${zipRoot}/${relativePath}`
  const data = readFileSync(join(sourceDir, relativePath))
  const compressed = deflateRawSync(data, { level: 9 })
  const crc = crc32(data)
  const local = localHeader(name, data, compressed, crc)
  locals.push(local)
  centrals.push(centralHeader(name, data, compressed, crc, offset))
  offset += local.length
}

const centralDirectory = Buffer.concat(centrals)
const end = Buffer.alloc(22)
end.writeUInt32LE(0x06054b50, 0)
end.writeUInt16LE(0, 4)
end.writeUInt16LE(0, 6)
end.writeUInt16LE(files.length, 8)
end.writeUInt16LE(files.length, 10)
end.writeUInt32LE(centralDirectory.length, 12)
end.writeUInt32LE(offset, 16)
end.writeUInt16LE(0, 20)

mkdirSync(dirname(outputFile), { recursive: true })
writeFileSync(outputFile, Buffer.concat([...locals, centralDirectory, end]))

const hash = createHash('sha256').update(readFileSync(outputFile)).digest('hex').slice(0, 12)
console.log(`已生成 ${relative(root, outputFile)}（${files.length} 个文件，sha256:${hash}）`)
