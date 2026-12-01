import { Space } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import DatePickerPlus, { type IDatePickerPlusProps } from '..';

type Range = Parameters<NonNullable<IDatePickerPlusProps['onChange']>>[0];

const presets: IDatePickerPlusProps['presets'] = [
  {
    label: '最近 24 小时',
    value: () => {
      const now = dayjs();
      return [now.subtract(24, 'hour'), now];
    }
  },
  {
    label: '2026 年第一季度',
    value: [dayjs('2026-01-01 00:00:00'), dayjs('2026-03-31 23:59:59')]
  }
];

export default function Presets() {
  const [range, setRange] = useState<Range>(null);

  return (
    <Space orientation="vertical" size={16}>
      <DatePickerPlus
        layout="panel"
        placeholder={['开始日期', '结束日期']}
        value={range}
        onChange={setRange}
      />
      <output>
        {range ? range.map(date => date?.format('YYYY-MM-DD') ?? '不限').join(' 至 ') : '全部日期'}
      </output>
      <DatePickerPlus
        layout="panel"
        placeholder={['开始时间', '结束时间']}
        showTime
        presets={presets}
      />
      <DatePickerPlus layout="selectItem" type="month" />
    </Space>
  );
}
