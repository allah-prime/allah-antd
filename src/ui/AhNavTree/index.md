---
title: AhNavTree 侧栏树
group:
  title: 布局
  order: 4
---

# AhNavTree 侧栏树

带搜索、分组、选中和右键菜单的侧栏树。分组用条目的 `group` 字段，嵌套用 `children`。

## 何时使用

会话列表、设置导航这类需要搜索和右键操作的侧栏。

## API

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| items | 树数据 | `IAhNavTreeItem[]` |
| selectedKey | 当前选中 key | `string` |
| onSelect | 选中回调 | `(key: string) => void` |
| searchPlaceholder | 搜索框占位 | `string` |
| menuItems | 右键菜单 | `IAhNavTreeMenuItem[]` |
| onMenuClick | 菜单点击，参数为动作 key 和条目 key | `(action: string, itemKey: string) => void` |
