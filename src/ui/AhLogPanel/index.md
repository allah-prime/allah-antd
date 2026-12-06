---
title: AhLogPanel 日志面板
group:
  title: 数据展示
  order: 2
---

# AhLogPanel 日志面板

等宽展示一段日志。打开「跟随底部」后，文本变长时自动滚到末尾。这不是终端仿真，不执行命令。

## 何时使用

运行输出、安装进度、机器命令回显需要一块只读日志区域。

## API

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| text | 日志全文 | `string` |
| defaultFollow | 非受控时是否跟随，默认 true | `boolean` |
| follow | 受控的跟随状态 | `boolean` |
| onFollowChange | 跟随开关变化 | `(follow: boolean) => void` |
| height | 日志区高度，默认 240 | `number \| string` |
