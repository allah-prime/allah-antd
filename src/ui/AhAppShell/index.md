---
title: AhAppShell 应用壳
group:
  title: 布局
  order: 4
---

# AhAppShell 应用壳

左侧 56px 图标栏（支持徽标、底部独立入口与自定义插槽），中间可选 304px 悬浮圆角二级侧栏（支持折叠与移动端抽屉），右侧为可选 56px 顶栏和内容区。

## 何时使用

整站工作台需要固定图标导航、按模式切换二级侧栏与顶栏显隐，同时兼容深浅主题与窄屏布局时使用。

## API

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| items | 图标栏上方入口 | `IAhAppShellItem[]` |
| footerItems | 图标栏底部入口 | `IAhAppShellItem[]` |
| footerExtra | 图标栏底部扩展插槽（如用户头像浮层） | `ReactNode` |
| activeKey | 当前选中的 key | `string` |
| onActiveChange | 切换入口 | `(key: string) => void` |
| sidebar | 二级侧栏内容 | `ReactNode` |
| sidebarVisible | 是否展示二级侧栏，默认 true | `boolean` |
| sidebarCollapsed | 桌面端是否收起二级侧栏，默认 false | `boolean` |
| mobileSidebarOpen | 移动端侧栏抽屉开关 | `boolean` |
| onMobileSidebarClose | 移动端侧栏抽屉关闭回调 | `() => void` |
| header | 顶栏（不传时隐藏顶栏） | `ReactNode` |
| contentFullBleed | 内容区是否全幅撑满不加滚动包裹 | `boolean` |
| children | 内容区 | `ReactNode` |

`IAhAppShellItem` 含 `key`、`label`、可选 `icon`、可选 `badge`（数字徽标）。
