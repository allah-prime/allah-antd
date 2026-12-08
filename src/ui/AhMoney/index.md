---
title: AhMoney / AhNumber 金额与数值展示
toc: content
group:
  title: 数据展示
  order: 2
---

# AhMoney / AhNumber 金额与数值展示

用于统一展示服务端高精度 `BigDecimal` 数值字符串（如 `120.000000000`、`5625.000000`、`13805.309735`），全程使用纯字符串十进制解析与 BigInt 舍入，不经过 JS 浮点运算，自动去掉小数末尾多余的 `0`，保留真实高精度非零位。

同时提供 `moneyValueTypeMap`（及聚合后的 `ahValueTypeMap`），挂载到 `ProConfigProvider valueTypeMap` 后，所有 `ProTable` / `AhProTable` / `AhPageContent` / `BetaSchemaForm` 与 `AhFormDetail` 均可直接使用 `valueType: 'ahMoney' | 'ahPrice' | 'ahNumber' | 'ahQty' | 'ahPercent'`。

## 代码演示

<code src="./demo/basic.tsx"></code>

## API

### AhMoney

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 金额值（推荐服务端字符串） | `string \| number \| null` | - |
| symbol | 货币符号，传 `false` 不显示 | `string \| false` | `false` |
| currency | 货币代码，拼接在数字后 | `string` | - |
| minDecimals | 最少保留小数位 | `number` | `2` |
| maxDecimals | 最多保留小数位，未传保留全部非零精度 | `number` | - |
| trimTrailingZeros | 是否去掉小数末尾多余的 0 | `boolean` | `true` |
| thousandSeparator | 是否启用千分位逗号 | `boolean` | `true` |
| emptyText | 空值展示内容 | `ReactNode` | `'—'` |
| colorize | 负数时是否使用语义错误色 | `boolean` | `false` |

### AhNumber

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| value | 数值（推荐服务端字符串） | `string \| number \| null` | - |
| minDecimals | 最少保留小数位 | `number` | `0` |
| maxDecimals | 最多保留小数位，未传保留全部非零精度 | `number` | - |
| trimTrailingZeros | 是否去掉小数末尾多余的 0 | `boolean` | `true` |
| thousandSeparator | 是否启用千分位逗号 | `boolean` | `true` |
| prefix | 前缀节点 | `ReactNode` | - |
| suffix | 后缀节点（如 `%`） | `ReactNode` | - |
| emptyText | 空值展示内容 | `ReactNode` | `'—'` |
| colorize | 负数时是否使用语义错误色 | `boolean` | `false` |
