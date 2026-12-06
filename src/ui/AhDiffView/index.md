---
title: AhDiffView 差异视图
group:
  title: 数据展示
  order: 2
---

# AhDiffView 差异视图

按行对比 `before` 和 `after`，相同行保持原样，删除行和新增行用不同底色标出。超长文本不再做逐行对齐，整段标成删除和新增。

## 何时使用

版本历史、配置变更需要给人看文本差异，而工具库里的 diff 只返回数据。

## API

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| before | 修改前文本 | `string` |
| after | 修改后文本 | `string` |
| emptyText | 两边都为空时的提示 | `string` |
