---
title: AhEChart 图表容器
group:
  title: 数据展示
  order: 2
---

# AhEChart 图表容器

挂载一个 ECharts 实例，负责初始化和销毁，并在容器尺寸变化时重绘。图表配置由调用方通过 `option` 传入。主题跟随 antd 的背景色，深色容器使用 ECharts 的 `dark` 主题。

## 何时使用

统计页需要折线、柱状或热力图，而 `ChartCard` / `NumberInfo` 只展示数字。

## API

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| option | ECharts 配置 | `EChartsOption` |
| height | 高度，默认 280 | `number \| string` |
| className | 容器类名 | `string` |
