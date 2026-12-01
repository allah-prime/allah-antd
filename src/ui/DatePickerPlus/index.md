---
title: DatePickerPlus 日期选择
toc: content
group:
  title: 数据录入
  order: 3
---

# DatePickerPlus 日期选择

用于报表、列表等需要按日期或日期时间筛选的场景。打开日期面板后，可以选择预设范围，也可以从日历中选起止日期。

## 面板预设

<code src="./demo/Presets.tsx"></code>

默认提供今日、昨日、最近 7 天、最近 30 天、本周、本月、上月、本年。预设在使用时按本地时区计算。最近 N 天包含当天，本周为周一至周日，本月和本年覆盖完整自然周期。开启 showTime 后，默认预设的起止时间分别为 00:00:00 和 23:59:59。

## API

| 属性 | 说明 | 默认值 |
| --- | --- | --- |
| layout | panel 只显示范围选择器。radio 或 selectItem 同时显示面板外的快捷按钮或下拉框 | radio |
| presets | Ant Design RangePicker 预设，支持固定范围和返回范围的函数。传空数组时隐藏面板预设 | 默认日期预设 |
| value | 受控日期范围，传 null 清空 | — |
| defaultValue | 非受控初始范围，传 null 从空白开始 | panel 为空，其他布局为今日 |
| onChange | 范围变更回调，清空时收到 null | — |
| pickerChange | 旧版回调，收到 [Dayjs, Dayjs]。仅使用这个回调时默认隐藏清空按钮，旧版下拉框的「全部」仍返回本年范围 | — |
| type | 旧版初始快捷范围，可用 today、week、month、year。value 或 defaultValue 优先 | — |
| openDatePicker | 是否显示范围选择器 | true |

其他常用 RangePicker 属性可直接传入，例如 showTime、format、placeholder、disabledDate 和 allowClear。需要限制预设的可选日期时，使用 panel 布局可沿用原生面板的校验。

单日期或会计期间使用 `<DatePickerPlus.Single />` 或 `<DatePickerPlus.Single picker="month" />`。日期面板提供今日、昨日，月份面板提供本月、上月。可以用 `presets` 自定义。区间选择器的内置预设通过 `dateRangePresets` 导出，可追加报表自己的统计周期。
