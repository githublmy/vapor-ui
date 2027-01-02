# AI Skill 速查包

给 AI 编码助手用的 vapor-ui 技能包。安装后，AI 在写 uni-app x 页面时会先读 `SKILL.md`，再按需查阅组件 API、蒸汽模式约束、主题变量和工具方法，避免编造组件、属性或写出 App 端不生效的样式。

<a class="skill-download" href="../skills/vapor-ui.zip" download>下载 vapor-ui Skill（zip，约 80 KB）</a>

包内结构：

```text
vapor-ui/
├── SKILL.md               # 入口：何时使用、工作流、硬性约定、组件速查
└── references/
    ├── components.md      # 101 个组件的属性 / 事件 / 插槽 / 方法
    ├── constraints.md     # 蒸汽模式选择器、继承、布局、点击态等限制
    ├── theming.md         # 主题色板与各组件 CSS 变量
    ├── utils.md           # toast / notify / imagePreview / locale / 日期农历 / 防抖节流 / ID / 持久化
    └── request.md         # request：调用方式、配置、拦截器、中断、业务封装
```

> 包内只包含组件库自身的用法，不含更新日志、演示页说明或项目构建脚本。

> 本仓库已把同一份技能放在 `.trae/skills/vapor-ui/`，用 Trae 打开仓库即可自动发现，无需再下载。

## 安装

### OpenCode（推荐）

OpenCode 会自动发现以下目录中的 skill：

| 范围 | 目录 |
| --- | --- |
| 项目级 | `.opencode/skills/` |
| 用户级 | `~/.config/opencode/skills/` |
| 兼容目录 | `.claude/skills/`、`.agents/skills/` |

把 zip 解压到项目根目录的 `.opencode/skills/` 下，得到 `.opencode/skills/vapor-ui/SKILL.md` 即可。

```bash
# macOS / Linux
unzip vapor-ui.zip -d .opencode/skills
```

```powershell
# Windows PowerShell
Expand-Archive vapor-ui.zip -DestinationPath .opencode\skills
```

只想让当前用户的所有项目都能用时，解压到 `~/.config/opencode/skills/`。

### Claude Code

Claude Code 使用同一套 `SKILL.md` 目录规范：

- 项目级：`.claude/skills/vapor-ui/SKILL.md`
- 用户级：`~/.claude/skills/vapor-ui/SKILL.md`

把解压后的 `vapor-ui` 目录放进对应位置即可。

### Cursor / 其他助手

没有 skill 机制的编辑器，可以把 `SKILL.md` 作为规则文件，或让 AI 按路径读取：

- Cursor：把 `SKILL.md` 内容放进 `.cursor/rules/vapor-ui.mdc`，并保留对 `references/` 的路径引用。
- 通用方式：在 `AGENTS.md` / `CLAUDE.md` / 项目说明里加一段：

```md
## vapor-ui

使用 vapor-ui 组件库时，先读 `.trae/skills/vapor-ui/SKILL.md`，
再按其中的指引查阅 `.trae/skills/vapor-ui/references/` 下的组件 API 与约束。
```

## AI 如何调用

安装后不需要手动把整份文档粘进对话：

1. **自动发现**：OpenCode 会把 skill 的 `name` 与 `description` 放进可用列表。当问题涉及 uni-app x、`vp-*` 组件、蒸汽模式样式或工具方法时，AI 会自动加载。
2. **显式调用**：在 OpenCode 输入框里用 `@vapor-ui` 提及该 skill，或直接说「用 vapor-ui 的 skill 写一个登录页」。
3. **工具调用**：AI 通过 `skill` 工具加载，参数为 skill ID：

```json
{ "id": "vapor-ui" }
```

加载后，`SKILL.md` 正文进入上下文；`references/` 不会一次性全部读入，AI 会根据任务按需读取对应文件。

## 验证是否生效

安装后问 AI：

> 用 vapor-ui 写一个登录页，包含账号、密码、记住我和登录按钮。

预期行为：

- 先读 `references/components.md` 再写代码；
- 使用 `vp-input`、`vp-checkbox`、`vp-button` 等真实组件；
- 数值属性用 `:` 绑定，例如 `:maxlength="20"`；
- 不写后代选择器或 `:active`；`gap` 在蒸汽模式 5.33+ 支持，低版本用 margin；
- 不出现 `vp-list` 之类不存在的组件。

再问一个请求相关的：

> 用 vapor-ui 的 request 封装一个 request，自动带 token，业务码非 0 转成错误。

预期行为：

- 用 `createRequest()` 建实例，而不是直接拼 `uni.request`；
- token 从 `uni.getStorageSync` 取，写在请求拦截器的 `headers` 里；
- 业务码错误用 `return Promise.reject(new RequestError(...))`，不用 `throw`；
- 判断错误类型用 `isRequestError()`，不用 `instanceof`。

## 内容说明

| 文件 | 何时被读取 |
| --- | --- |
| `SKILL.md` | 每次加载 skill 时 |
| `references/components.md` | 需要组件属性、事件、插槽、方法时 |
| `references/constraints.md` | 写样式、布局、点击态，或排查 App 端不生效时 |
| `references/theming.md` | 改主题色、深色模式、CSS 变量时 |
| `references/utils.md` | 使用 `toast` / `notify` / `imagePreview`、国际化（`locale`）、日期农历、防抖、节流、随机 ID 或 Pinia 持久化时 |
| `references/request.md` | 发请求、写请求 / 响应拦截器、中断请求、多实例与 baseURL 切换，或封装业务 request 时 |
