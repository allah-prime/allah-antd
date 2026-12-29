---
title: AhMobileSourceMark
group:
  title: 数据录入
  order: 2
nav:
  title: 移动端
  order: 5
  path: /mobiles
---

# AhMobileSourceMark 移动端标记

与 PC [`AhSourceMark`](/uis/ah-source-mark) **能力对齐**，交互形态为：**表单项摘要 + 底弹编辑**（PC 为内嵌面板）。选项由业务通过静态 `groups` 注入；PC 则走 `AhMarkSourceProvider` 按 `source` 拉数。

## 与 PC 对齐的行为

| 能力 | PC | 移动端 |
| --- | --- | --- |
| 分组内多选 | 是 | 是 |
| 自定义：输入 → 选分类 → 选色 →「添加」进**待选** | 是 | 是（待选区在自定义区下方，可关闭） |
| 底部计数 | 已选 n 个标签（含待选） | 同左 |
| 确认按钮 | 默认「确认添加」 | 同左 |
| 色板 | 默认 8 色，`customColorOptions` / `allowCustomColor` | 同左（色板在添加行下方整行换行） |
| 角标 `badges` | 按 value | 同左 |
| 组级/项级 `color`、`tagColor`、`primaryColor` | 是 | 是 |
| 弹内搜索 | 无 | 可选 `showSearch`（默认 `false`） |
| 摘要删除 / 关弹未保存确认 | 无 | 移动端 UI 增补 |

落库：移动端在 `onConfirm(tags, detail)` 中处理；`detail.customs` 含本次待写入自定义项（`name`、`tone` 分类名、`color`）。PC 在 `onConfirm` 内已帮调 `addTag`；移动端由业务等价实现（见 Demo）。

## 代码演示

<code src="../demos/AhSourceMarkDemo.tsx"></code>
