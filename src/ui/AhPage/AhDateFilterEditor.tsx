import { dateUtils } from '@allahjs/utils';
import dayjs from 'dayjs';
import type { IAhFilterField } from '../ahAntdTypes';
import DatePickerPlus from '../DatePickerPlus';

export default function AhDateFilterEditor({
  field,
  value,
  onChange,
  width,
  defaultOpen
}: {
  field: IAhFilterField;
  value: unknown;
  onChange: (value: unknown) => void;
  defaultOpen?: boolean;
  width?: number | string;
}) {
  if (field.type === 'date' || field.type === 'month') {
    const format = field.type === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';
    const date = typeof value === 'string' && value ? dayjs(value) : null;
    return (
      <DatePickerPlus.Single
        aria-label={field.label}
        picker={field.type}
        variant="borderless"
        defaultOpen={defaultOpen}
        style={{ width }}
        {...(field.fieldProps as object)}
        value={date?.isValid() ? date : null}
        onChange={next => onChange(next?.format(format))}
      />
    );
  }
  if (field.type === 'dateRange') {
    const range = value as { startDay?: string; endDay?: string } | undefined;
    const pair =
      range?.startDay && range?.endDay
        ? ([dayjs(range.startDay), dayjs(range.endDay)] as [dayjs.Dayjs, dayjs.Dayjs])
        : null;
    return (
      <DatePickerPlus
        layout="panel"
        variant="borderless"
        defaultOpen={defaultOpen}
        style={{ width }}
        {...(field.fieldProps as object)}
        value={pair}
        onChange={dates => {
          onChange(
            dates && dates[0] && dates[1]
              ? dateUtils.getStartEndTimeStr([dates[0], dates[1]], 'auto')
              : undefined
          );
        }}
      />
    );
  }
  return null;
}
