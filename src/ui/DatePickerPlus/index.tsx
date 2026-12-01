import { Flex, Radio, Select, type DatePickerProps } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import React from 'react';
import DatePicker from '../DayjsPicker/DatePicker';
import './index.less';

type RangePickerProps = React.ComponentPropsWithoutRef<typeof DatePicker.RangePicker>;
type RangeChangeValue = Parameters<NonNullable<RangePickerProps['onChange']>>[0];
type DType = 'today' | 'week' | 'month' | 'year' | '';

export type DDateType = [Dayjs, Dayjs];

export interface IDatePickerPlusProps extends Omit<RangePickerProps, 'onChange' | 'type'> {
  /** 兼容旧版，仅在起止日期都存在时调用。 */
  pickerChange?: (dates: DDateType) => void;
  /** 日期范围变化，清空时传入 null。 */
  onChange?: (dates: RangeChangeValue) => void;
  layout?: 'radio' | 'selectItem' | 'panel';
  openDatePicker?: boolean;
  /** 旧版初始快捷范围，优先使用 value 或 defaultValue。 */
  type?: DType;
}

const shortcutOptions = [
  { label: '今日', value: 'today' },
  { label: '本周', value: 'week' },
  { label: '本月', value: 'month' },
  { label: '本年', value: 'year' }
] satisfies Array<{ label: string; value: DType }>;

function dayRange(start: Dayjs, end = start): DDateType {
  return [start.startOf('day'), end.endOf('day').millisecond(0)];
}

export function getTimeDistance(type: DType): DDateType {
  const today = dayjs();
  switch (type) {
    case 'today':
      return dayRange(today);
    case 'week': {
      const monday = today.subtract((today.day() + 6) % 7, 'day');
      return dayRange(monday, monday.add(6, 'day'));
    }
    case 'month':
      return dayRange(today.startOf('month'), today.endOf('month'));
    default:
      return dayRange(today.startOf('year'), today.endOf('year'));
  }
}

function lastDays(count: number): DDateType {
  const today = dayjs();
  return dayRange(today.subtract(count - 1, 'day'), today);
}

export const dateRangePresets: NonNullable<RangePickerProps['presets']> = [
  { label: '今日', value: () => getTimeDistance('today') },
  { label: '昨日', value: () => dayRange(dayjs().subtract(1, 'day')) },
  { label: '最近 7 天', value: () => lastDays(7) },
  { label: '最近 30 天', value: () => lastDays(30) },
  { label: '本周', value: () => getTimeDistance('week') },
  { label: '本月', value: () => getTimeDistance('month') },
  {
    label: '上月',
    value: () => {
      const lastMonth = dayjs().subtract(1, 'month');
      return dayRange(lastMonth.startOf('month'), lastMonth.endOf('month'));
    }
  },
  { label: '本年', value: () => getTimeDistance('year') }
];

interface IState {
  range: RangePickerProps['value'];
}

class DatePickerPlus extends React.Component<IDatePickerPlusProps, IState> {
  state: IState = {
    range:
      this.props.defaultValue !== undefined
        ? this.props.defaultValue
        : this.props.type
          ? getTimeDistance(this.props.type)
          : this.props.layout === 'panel'
            ? null
            : [dayjs(), dayjs()]
  };

  componentDidMount() {
    const { type, value, defaultValue, pickerChange } = this.props;
    if (type && value === undefined && defaultValue === undefined && pickerChange) {
      const range = this.state.range;
      if (range?.[0] && range[1]) {
        pickerChange([range[0], range[1]]);
      }
    }
  }

  handleChange = (range: RangeChangeValue) => {
    const { value, pickerChange, onChange } = this.props;
    if (value === undefined) {
      this.setState({ range });
    }
    onChange?.(range);
    if (range?.[0] && range[1]) {
      pickerChange?.([range[0], range[1]]);
    }
  };

  render() {
    const {
      layout = 'radio',
      openDatePicker = true,
      pickerChange,
      type,
      value,
      defaultValue,
      onChange,
      presets,
      style,
      ...rangePickerProps
    } = this.props;
    const range = value === undefined ? this.state.range : value;
    const legacyChangeOnly = !!pickerChange && !onChange;
    const picker = openDatePicker && (
      <DatePicker.RangePicker
        {...rangePickerProps}
        value={range}
        onChange={this.handleChange}
        allowClear={rangePickerProps.allowClear ?? !legacyChangeOnly}
        presets={
          presets ??
          (rangePickerProps.picker === undefined || rangePickerProps.picker === 'date'
            ? dateRangePresets
            : undefined)
        }
        style={style ?? (layout === 'panel' ? undefined : { width: 256 })}
      />
    );

    if (layout === 'panel') {
      return picker;
    }

    const activeShortcut = shortcutOptions.find(({ value: shortcut }) => {
      const [start, end] = getTimeDistance(shortcut);
      return range?.[0]?.isSame(start, 'day') && range[1]?.isSame(end, 'day');
    })?.value;
    const disabled = Array.isArray(rangePickerProps.disabled)
      ? rangePickerProps.disabled.some(Boolean)
      : rangePickerProps.disabled;
    const chooseShortcut = (shortcut: DType) => {
      const next = shortcut || legacyChangeOnly ? getTimeDistance(shortcut) : null;
      this.handleChange(next);
    };

    return (
      <Flex align="center" gap={8} wrap className="salesExtraWrap">
        {layout === 'radio' ? (
          <Radio.Group
            aria-label="快捷日期"
            optionType="button"
            options={shortcutOptions}
            size={rangePickerProps.size}
            disabled={disabled}
            value={activeShortcut ?? ''}
            onChange={event => chooseShortcut(event.target.value)}
          />
        ) : (
          <Select<DType | null>
            className="ah_salesExtra"
            aria-label="快捷日期"
            size={rangePickerProps.size}
            disabled={disabled}
            style={{ width: 120 }}
            placeholder="快捷日期"
            value={range ? (activeShortcut ?? null) : ''}
            options={[{ label: '全部', value: '' }, ...shortcutOptions]}
            onChange={shortcut => chooseShortcut(shortcut ?? '')}
          />
        )}
        {picker}
      </Flex>
    );
  }
}

const singleDatePresets: DatePickerProps<Dayjs, false>['presets'] = [
  { label: '今日', value: () => dayjs() },
  { label: '昨日', value: () => dayjs().subtract(1, 'day') }
];

const singleMonthPresets: DatePickerProps<Dayjs, false>['presets'] = [
  { label: '本月', value: () => dayjs().startOf('month') },
  { label: '上月', value: () => dayjs().subtract(1, 'month').startOf('month') }
];

function SingleDatePicker({ picker = 'date', presets, ...props }: DatePickerProps<Dayjs, false>) {
  const defaults =
    picker === 'date' ? singleDatePresets : picker === 'month' ? singleMonthPresets : undefined;
  return <DatePicker {...props} picker={picker} presets={presets ?? defaults} />;
}

export default Object.assign(DatePickerPlus, { Single: SingleDatePicker });
