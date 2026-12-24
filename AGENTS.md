# AGENTS.md — allah-antd

> `@allahjs/antd` —— 基于 antd v6 封装的 React 业务组件库（组件源码在 `src/ui`、`src/edit`）。

## 设计风格约束（必读）

本项目的 UI 实现必须遵循 Ant Design v6 的设计语言，规范全文见根目录 `design.md`（源自 https://ant.design/design.md）。写组件、样式、布局前先对照它，核心红线：

- **间距**：一律贴合 4px 栅格（4 / 8 / 16 / 24 / 32），禁止魔法数字（如 `padding: 11px`、`gap: 13px`）；对齐 antd 组件自身的历史值除外
- **字体**：只用 400（正文/控件）和 600（标题/表头）两种字重；基础字号 14px；不用斜体、不用 700+
- **颜色**：不要硬编码 `#FFF`、`#FAFAFA` 等颜色值，优先 antd token / CSS 变量（组件库内可用 `cssTokenSync` 生成的 `--ant-*` 变量）；三层表面模型（bg-layout / bg-container / bg-elevated）按角色取色
- **按钮层级**：同一决策区域只有一个 `primary` 按钮，其余降级为 `default`
- **预设彩色**（blue ~ lime）：只用于 Tag、图表和分类可视化，不做主 UI 颜色
- **动效**：时长/缓动用 antd token（`motionDuration*` / `motionEase*`），不自造 cubic-bezier
- **圆角**：控件 6px、卡片/弹层表面 8px、Tag/小件 4px，相邻元素不混用圆角
- **排布组件**：按钮组、图标组等用 antd 布局组件（`Space` / `Flex` / `Row`/`Col`），不裸排 DOM

## E2E 测试

E2E 回归用 Playwright（测试位于 `e2e/`，运行 `pnpm e2e`）：

- 目标页面用 dumi 的 `~demos/:id` 独立路由（只渲染 demo 本身，无文档站导航干扰），demo-id 规则：`{组件目录名}-{demo文件名}` 全小写，如 `ahformdetail-demo-editabledemo`
- dev server（9527）由 Playwright webServer 自动拉起或复用已在运行的实例
- 新组件的回归用例按 `e2e/<组件>.spec.ts` 扩展，选择器优先复用组件稳定的业务类名（如 `.ah-form-detail-cell`）

## 版本发布（全自动，禁止手动干预）

版本发布由 CI 全自动完成，任何人和 AI 都**不需要也不要**手动发布：

- 推送到 `main` 分支后，`.github/workflows/npm-publish.yml` 会自动执行 `semantic-release`：发 npm 包、打 git tag、写 `CHANGELOG.md`、建 GitHub Release。同时 `static.yml` 会自动部署文档到 GitHub Pages。
- 版本号完全由 commit message 决定（angular 规范）：`fix:` → patch，`feat:` → minor，`BREAKING CHANGE` footer 或 `type!:` → major，其余 type（`chore:`/`docs:` 等）不发版。
- 因此：**不要手动改 `package.json` 的 `version`**（CI 会覆盖它）、**不要运行 `npm publish` / `pnpm publishNpm`**、**不要手动打 tag 或建 Release**。
- 即使需求或定版方案中出现 `x.y.z -> x.y+1.0` 等版本表述，也仅代表通过 `feat:` / `fix:` 提交触发 CI 升版，**严禁动手修改 `package.json` 的 `version` 字段**，也**严禁在交付说明中提示用户手动发包**。
- 跨包联调（如依赖 `@allahjs/tiptap` / `@allahjs/utils` 未发版改动）：本地验证可临时用 `link:../...`，但提交前**严禁保留 `link:` / `file:`**；须先将上游仓推 `main` 等 CI 自动发版后，查线上最新版本号写入 `package.json` 并执行 `pnpm install` 同步 `pnpm-lock.yaml`（CI 启用 `--frozen-lockfile`），再推送本仓 `main`。
- 发布失败（如 CI 报错）时，先检查 commit message 是否符合规范、CI 日志哪里出错，而不是试图本地发版绕过。

## Skills 约定

项目级 skill 真源在仓库内，修改后必须同步到用户主目录下的同名 skill（供其他项目全局使用）：

- 修改 `.agents/skills/ah-page-content/SKILL.md` 后，必须把它复制到用户主目录的 `~/.agents/skills/ah-page-content/SKILL.md`（即用户级 skill 目录，路径中的 `~` 为当前用户主目录）。

```bash
# 每次改动 .agents/skills/ah-page-content/SKILL.md 后执行（~ 为用户主目录）
mkdir -p ~/.agents/skills/ah-page-content
cp .agents/skills/ah-page-content/SKILL.md ~/.agents/skills/ah-page-content/SKILL.md
```

正反例：

```text
❌ 只改了仓库内的 .agents/skills/ah-page-content/SKILL.md 就结束任务
✅ 改完后复制同一份文件到 ~/.agents/skills/ah-page-content/SKILL.md 再结束
```

> 注意：反向（用户级 → 项目级）不适用，项目级文件是唯一真源，不要从用户级反向覆盖。
