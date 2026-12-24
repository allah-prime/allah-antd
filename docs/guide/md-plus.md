---
nav: 研发
group:
  title: 进阶
  order: 2
order: 3
---

# md-plus 富文本与 SSE 流式

`AhEditor` / `AhNotion` 内置 **md-plus** 复杂渲染模式：把 Markdown 围栏代码块渲染为可交互的图表、卡片、沙箱小工具等，并支持 SSE 流式逐字灌入。**默认关闭，未开启时对老项目零影响。**

在线演示：[AhEditor → md-plus 演示](/edit/ah-editor)（页内 `MdPlusDemo`）。

## 快速开始

```tsx | pure
import { AhEditor } from '@allahjs/antd';
import 'katex/dist/katex.min.css'; // 使用 LaTeX 时引入

<AhEditor
  usage={usage}
  permission="public"
  renderMode="block"
  value={markdown}
  onChange={setMarkdown}
  mdPlus={{
    onAsk: (question) => sendToChat(question), // 图表下钻 / 卡片按钮 / 表单提交 / 小工具 ask
    onNavigate: (href) => history.push(href)    // 仅站内安全路径
  }}
  streaming={isStreaming} // SSE 流式灌入时置 true，结束置 false
/>;
```

`mdPlus` 取值：`true`（全套默认）或 `IMdPlusConfig`。

## IMdPlusConfig

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| features | 子能力开关：`visChart` / `uiCard` / `widgetHtml` / `mermaid` / `infographic` / `callout` / `math` | `IMdPlusFeatures` | 全部 `true` |
| onAsk | 交互组件发起追问的回调 | `(question: string) => void` | - |
| onNavigate | 站内安全链接跳转回调；未传时 `#锚点` 页内定位、`/...` 新标签打开 | `(href: string) => void` | - |
| monacoSourceModal | 编辑态是否用 Monaco 弹窗编辑围栏源码 | `boolean` | `true` |
| customRenderers | 自定义围栏渲染器扩展槽（如 `tui-*`） | `CodeBlockRenderers` | - |
| enableSlashItems | block 模式注入 `/图表`、`/指标卡` 等斜杠模板 | `boolean` | `true` |

## 支持的围栏

| 围栏 | 能力 |
| --- | --- |
| `vis-chart` / `vis` | 基于 `@antv/gpt-vis` 的 14 种图型；柱/折/面积快切、图/表切换、CSV/PNG 导出、放大、下钻追问 |
| `ui-card`（别名 `llm-ui` / `ai-ui`） | `metric-cards`、`interactive-table`、`document-card`、`action-form`、`quick-actions` |
| `widget-html`（别名 `html-widget`） | 沙箱小工具，`window.aiWidget.ask(prompt)` 追问桥接 |
| `mermaid` | 流程图 / 时序图 / ER 图 |
| `infographic` | `@antv/infographic` 声明式信息图 |
| `> [!NOTE]` 等 | GFM Callout：`NOTE` / `TIP` / `IMPORTANT` / `WARNING` / `CAUTION` |
| `$...$` / `$$...$$` | LaTeX 公式 |

协议细节与各图型 JSON 模板见 md-plus 协议规范。畸形 JSON 会降级为源码展示，不白屏。

## 可选依赖

重型依赖均为 **optional peerDependencies**，运行时动态 `import()`；未安装时提示「需安装对应依赖包」并可切源码查看。按需安装：

```bash
pnpm add @antv/gpt-vis @antv/infographic mermaid katex
```

## 流式灌入（streaming）

`streaming={true}` 时：

1. 编辑器自动只读，`onChange` 静音；
2. 100ms 节流（首尾触发）；
3. 尾部未闭合的重型围栏显示「正在生成…」占位，闭合后一次成型；
4. 顶层块增量 Diff，已完成块 DOM 不卸载、不闪烁，且不写入撤销栈；
5. `streaming` 变回 `false` 时立即落最终文本并恢复可编辑。

## 安全约束

- **widget-html**：`<iframe sandbox="allow-scripts">`（不含 `allow-same-origin`）+ `referrerPolicy="no-referrer"` + 离线 CSP（`default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:;`）；高度经 `postMessage` 上报，限制在 160–820px。
- **链接白名单**：`href` / `sourcePath` / `_href` 仅允许站内 `/...` 与 `#锚点`，拦截 `/api`、`//`、`/\`、外链与 `javascript:`。

## 自定义围栏

```tsx | pure
<AhEditor
  mdPlus={{
    customRenderers: {
      'tui-card': { label: '业务卡片', render: ({ code }) => <MyCard yaml={code} /> }
    }
  }}
/>
```

## 底层能力（`@allahjs/tiptap`）

`ATiptap` / `ANotion` 暴露同名 props：`codeBlockRenderers`、`enableCallout`、`enableMath`、`streaming`、`extraExtensions`；`TiptapRender` 的 `IRenderConfig.codeBlockRenderers` 支持只读 JSON 静态渲染。内核保持零 Antd、零图表库依赖。
