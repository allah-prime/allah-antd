import { FieldLabel, ProForm } from '@ant-design/pro-components';
import dayjs from 'dayjs';
import { useState } from 'react';
import DatePickerPlus, { type IDatePickerPlusProps } from '../DatePickerPlus';

function LightDateRangePicker({
  label,
  value,
  onChange,
  placement,
  variant
}: Pick<IDatePickerPlusProps, 'onChange' | 'placement' | 'variant'> & {
  label: string;
  value?: unknown;
}) {
  const [open, setOpen] = useState(false);
  const saved = value as { startDay?: string; endDay?: string } | null | undefined;
  const dates = Array.isArray(value) ? value : [saved?.startDay, saved?.endDay];
  const start = dates[0] ? dayjs(dates[0]) : null;
  const end = dates[1] ? dayjs(dates[1]) : null;
  const hasValue = Boolean(start?.isValid() && end?.isValid());

  return (
    <FieldLabel
      label={label}
      variant={variant === 'underlined' ? undefined : variant}
      onClick={!hasValue && !open ? () => setOpen(true) : undefined}
      allowClear={false}
      downIcon={!hasValue && !open}
      style={hasValue ? { paddingInlineEnd: 0 } : undefined}
      value={
        hasValue || open ? (
          <DatePickerPlus
            layout="panel"
            aria-label={label}
            placement={placement}
            variant={variant}
            value={hasValue ? [start, end] : null}
            open={open}
            onOpenChange={setOpen}
            onChange={next => {
              onChange?.(next);
              if (!next) setOpen(false);
            }}
          />
        ) : null
      }
    />
  );
}

export default function LightDateRangeField({
  name,
  label,
  variant,
  fieldProps
}: {
  name: string;
  label: string;
  variant?: IDatePickerPlusProps['variant'];
  fieldProps?: Pick<IDatePickerPlusProps, 'placement'>;
}) {
  return (
    <ProForm.Item name={name} noStyle>
      <LightDateRangePicker label={label} variant={variant} placement={fieldProps?.placement} />
    </ProForm.Item>
  );
}
