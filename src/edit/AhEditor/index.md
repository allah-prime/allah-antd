---
toc: content
group:
  title: 数据录入
  order: 1
---
# AhEditor

通用富文本编辑器，基于 `@allahjs/tiptap`。默认公文风格（`renderMode="gov"`），也可传入 `normal` / `custom`。

块编辑请使用 [AhNotion](/edit/ah-notion)；若必须在 `AhEditor` 上开启，可传 `renderMode="block"`（底层等价 `notion`）。

图片与文件上传由 `AhEditor` 统一注入 `imageUploader` / `fileUploader`（`AhAntdConfig` 的 `fileKeyRequest` + `uploadFile` + `generateSignUrlReq`）。持久化换签见 [AhNotion 文档](/edit/ah-notion#coskey-换签防止临时-url-过期)。

## 数据格式

`mode` 控制 `value` / `onChange` 的格式，**默认 `md`**。不传即可按 Markdown 读写：

```tsx | pure
<AhEditor
  bucket={bucket}
  usage={fileUpload2Usage.RICH_TEXT}
  permission={AhPermissionEnum.PUBLIC}
/>
```

需要 HTML 或 Tiptap JSON 时再显式指定：

```tsx | pure
<AhEditor mode="md" />
<AhEditor mode="html" />
<AhEditor mode="json" />
```

| mode | value / onChange |
| --- | --- |
| `md`（默认） | Markdown 字符串 |
| `html` | HTML 字符串 |
| `json` | Tiptap JSON 对象 |

## API

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| renderMode | 渲染模式 | `'gov' \| 'normal' \| 'custom' \| 'block'` | `'gov'` |
| mode | 数据格式 | `'md' \| 'html' \| 'json'` | `'md'` |
| usage | 文件上传用途 | `IUseType` | - |
| permission | 文件权限 | `string` | - |
| preview | 只读预览 | `boolean` | `false` |
| allowSourceMode | 开启纯文本源码 / 分栏 / 预览切换栏；传 `true` 默认为 `['rich', 'source', 'preview']`，也可传自定义顺序数组 | `boolean \| IAhEditorEditMode[]` | - |
| editMode | 受控视图模式（`'rich' \| 'source' \| 'split' \| 'preview'`）；仅传 `editMode="source"` 且未开启 `allowSourceMode` 时直接渲染纯源码编辑器 | `IAhEditorEditMode` | - |
| defaultEditMode | 非受控初始视图模式 | `IAhEditorEditMode` | `'rich'` |
| onEditModeChange | 视图模式切换回调 | `(editMode: IAhEditorEditMode) => void` | - |
| sourceEditorOpt | 源码模式透传给 `MonacoEditor` 的配置 | `Partial<IMonacoEditorProps>` | - |
| editorOpt | 透传底层编辑器 props | `IATiptapProps & Partial<IANotionProps>` | - |

### 纯文本 / Markdown 源码与分栏预览

录入含 `ui-card`、`mermaid`、`> [!IMPORTANT]` 等 `md-plus` 语法的文档时，可开启 `allowSourceMode` 切换到 Monaco 纯文本源码模式，避免富文本节点拆分。

<code src="./demo/SourceModeDemo.tsx" ></code>

### md-plus 富文本与 SSE 流式模式

开启 `mdPlus` 后支持 `vis-chart` / `vis`、`ui-card`、`widget-html`、`mermaid`、`infographic`、GFM Callout 与 LaTeX；配合 `streaming` 可实现 SSE 流式逐字灌入（自动只读 + 节流 + 未闭合围栏遮罩 + 顶层块增量 Diff Patch）。默认关闭时对老项目零影响。

<code src="./demo/MdPlusDemo.tsx" ></code>

### 正常使用

<code src="./demo/demo1.tsx" ></code>

### 在表单中使用

<code src="./demo/FormDemo1.tsx" ></code>
