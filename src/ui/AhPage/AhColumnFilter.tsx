import { LabelIconTip, type ProColumns } from '@ant-design/pro-components';
import { Flex } from 'antd';
import type { IAhFilterField } from '../ahAntdTypes';
import AhFieldDropdown from './AhFieldDropdown';

export function withColumnFilters<T, V>(
  columns: ProColumns<T, V>[],
  fields: IAhFilterField[] | undefined,
  values: Record<string, unknown>,
  onChange: (patch: Record<string, unknown>) => void
): ProColumns<T, V>[] {
  const byColumn = new Map(
    fields?.filter(field => field.headerColumn).map(field => [field.headerColumn, field])
  );
  if (!byColumn.size) return columns;

  const decorate = <ValueType,>(items: ProColumns<T, ValueType>[]): ProColumns<T, ValueType>[] =>
    items.map(column => {
      if (column.children?.length) return { ...column, children: decorate(column.children) };
      const key = column.key ?? column.dataIndex;
      const field = typeof key === 'string' ? byColumn.get(key) : undefined;
      if (!field || column.filters || column.filterDropdown) return column;

      const { title, tooltip, ellipsis } = column;
      return {
        ...column,
        title: (schema, type, dom, rowIndex) => {
          const label =
            typeof title === 'function' ? title({ ...schema, title }, type, dom, rowIndex) : title;
          if (type !== 'table') return label;
          return (
            <Flex component="span" align="center" justify="space-between" gap={4}>
              {typeof title === 'function' ? (
                label
              ) : (
                <LabelIconTip
                  label={label}
                  tooltip={tooltip}
                  ellipsis={typeof ellipsis === 'boolean' ? ellipsis : ellipsis?.showTitle}
                />
              )}
              <AhFieldDropdown
                trigger="header"
                field={field}
                value={values[field.name]}
                onChange={value => onChange({ [field.name]: value })}
              />
            </Flex>
          );
        }
      };
    });
  return decorate(columns);
}
