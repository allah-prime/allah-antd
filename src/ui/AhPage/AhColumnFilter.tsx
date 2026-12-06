import { LabelIconTip, type ProColumns } from '@ant-design/pro-components';
import { Flex } from 'antd';
import type { IAhFilterField } from '../ahAntdTypes';
import AhAntdConfig from '../utils/AhAntdConfig';
import AhFieldDropdown from './AhFieldDropdown';

/**
 * 解析筛选字段要挂到的列键。
 * 显式字符串优先；false 不挂；未设置时在全局开关打开后用字段 name。
 * @param field 与左侧筛选共用的字段
 * @return 列 key 或 dataIndex；不挂表头时无返回值
 */
function resolveHeaderColumn(field: IAhFilterField): string | undefined {
  if (field.headerColumn === false) {
    return undefined;
  }
  if (typeof field.headerColumn === 'string' && field.headerColumn.length > 0) {
    return field.headerColumn;
  }
  if (AhAntdConfig.getTableConfig().headerFilter) {
    return field.name;
  }
  return undefined;
}

export function withColumnFilters<T, V>(
  columns: ProColumns<T, V>[],
  fields: IAhFilterField[] | undefined,
  values: Record<string, unknown>,
  onChange: (patch: Record<string, unknown>) => void
): ProColumns<T, V>[] {
  const byColumn = new Map<string, IAhFilterField>();
  fields?.forEach(field => {
    const columnKey = resolveHeaderColumn(field);
    if (!columnKey) {
      return;
    }
    // 表头下拉沿用这份字段；补上列键后，搜索和批量选择与显式 headerColumn 一致。
    byColumn.set(columnKey, { ...field, headerColumn: columnKey });
  });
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
