---
title: AhResizableDrawer 可拖宽抽屉
group:
  title: 布局
  order: 4
---

# AhResizableDrawer 可拖宽抽屉

在 antd Drawer 上增加 4px 拖动条。默认宽 440px，可限制最小和最大宽度。

## 何时使用

侧边详情或产物面板需要由用户拉宽，而 antd Drawer 的宽度是固定的。

## API

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| open | 是否打开 | `boolean` |
| title | 标题 | `ReactNode` |
| defaultWidth | 初始宽度，默认 440 | `number` |
| minWidth | 最小宽度，默认 280 | `number` |
| maxWidth | 最大宽度，默认 800 | `number` |
| placement | 出现位置，默认 right | `'left' \| 'right'` |
| onClose | 关闭回调 | `() => void` |
| children | 内容 | `ReactNode` |
