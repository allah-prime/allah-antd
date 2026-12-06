import { CheckOutlined, PlusOutlined } from '@ant-design/icons';
import { FieldLabel } from '@ant-design/pro-components';
import { Divider, Popover, Space, Tag, Typography, theme } from 'antd';
import type { SizeType } from 'antd/lib/config-provider/SizeContext';
import type { TooltipPlacement } from 'antd/lib/tooltip';
import React, { useMemo, useState } from 'react';
import type {
  ISelectOptionConfig,
  ISelectOptionTag,
  ISelectSearchOption,
  ISelectSearchProps,
  SelectOptionField,
  SelectSearchValue
} from '../interface/component';
import SelectSearch from './index';
import SelectOptionItem from './SelectOptionItem';

const TAG_STYLE = { marginInlineEnd: 0 } as const;

const readField = <R,>(row: any, field?: SelectOptionField<any, R>): R | undefined => {
  if (field === undefined || row === undefined || row === null) {
    return undefined;
  }
  return typeof field === 'function' ? field(row) : row[field];
};

const isOptionTag = (val: unknown): val is ISelectOptionTag =>
  typeof val === 'object' && val !== null && !React.isValidElement(val) && 'text' in val;

const renderSlot = (val: unknown): React.ReactNode => {
  if (val === undefined || val === null || val === false || val === '') {
    return undefined;
  }
  if (isOptionTag(val)) {
    return (
      <Tag color={val.color} style={TAG_STYLE}>
        {val.text}
      </Tag>
    );
  }
  return val as React.ReactNode;
};

export interface SelectSearchLightProps<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
> extends ISelectSearchProps<V, T, RecordType> {
  /** 轻量筛选芯片标签名 */
  label?: React.ReactNode;
  variant?: 'outlined' | 'filled' | 'borderless';
  lightSize?: SizeType;
  placement?: TooltipPlacement;
}

/**
 * 轻量筛选（LightFilter）专用形态：
 * - 收起态：渲染 ProComponents FieldLabel 芯片，回显 selectedLabel
 * - 展开态：Popover 内嵌 SelectSearch renderPanel，完整支持搜索、optionConfig/optionRender 复杂项、单选/多选与 addItem
 */
function SelectSearchLightInner<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
>({
  label,
  variant = 'outlined',
  lightSize,
  placement = 'bottomLeft',
  value,
  onChange,
  options = [],
  records,
  optionConfig,
  optionRender,
  labelRender,
  mode,
  allowClear = true,
  disabled,
  addItem,
  addItemText = '创建新的选项',
  popupMatchSelectWidth,
  showSearchBar = 'auto',
  searchThreshold = 6,
  ...rest
}: SelectSearchLightProps<V, T, RecordType>) {
  const { token } = theme.useToken();
  const [open, setOpen] = useState(false);
  const isMultiple = mode === 'multiple' || mode === 'tags';

  const selectedValues = useMemo<V[]>(() => {
    if (value === undefined || value === null || value === '') return [];
    return (Array.isArray(value) ? value : [value]) as V[];
  }, [value]);

  const mappedOptions = useMemo<T[]>(() => {
    if (!records || !optionConfig) return options;
    return records.map(row => {
      const val =
        optionConfig.value !== undefined
          ? readField<V>(row, optionConfig.value)
          : ((row as any)?.value ?? (row as any)?.id);
      const title = readField(row, optionConfig.title);
      const selected =
        optionConfig.selectedLabel !== undefined
          ? readField(row, optionConfig.selectedLabel)
          : title;
      return {
        value: val as V,
        label: title,
        selectedLabel: selected,
        data: row
      } as T;
    });
  }, [records, optionConfig, options]);

  const optionMap = useMemo(
    () => new Map(mappedOptions.map(item => [String(item.value), item])),
    [mappedOptions]
  );

  const summaryValue = useMemo<React.ReactNode>(() => {
    if (!selectedValues.length) return undefined;
    const labels = selectedValues.map(val => {
      const opt = optionMap.get(String(val));
      if (labelRender) {
        return labelRender(opt, { label: opt?.label ?? String(val), value: val });
      }
      return opt?.selectedLabel ?? opt?.label ?? String(val);
    });
    return selectedValues.reduce<React.ReactNode[]>((acc, val, idx) => {
      if (idx > 0) acc.push('，');
      acc.push(<React.Fragment key={String(val)}>{labels[idx]}</React.Fragment>);
      return acc;
    }, []);
  }, [selectedValues, optionMap, labelRender]);

  const renderItemContent = (item: T, index: number) => {
    if (optionRender) return optionRender(item, { index });
    if (optionConfig) {
      const cfg = optionConfig as ISelectOptionConfig<any, any>;
      const row = item.data !== undefined ? item.data : item;
      return (
        <SelectOptionItem
          code={readField(row, cfg.code)}
          title={readField(row, cfg.title) ?? item.label}
          tag={cfg.tag ? renderSlot(cfg.tag(row)) : undefined}
          extra={cfg.extra !== undefined ? renderSlot(readField(row, cfg.extra as any)) : undefined}
          description={readField(row, cfg.description)}
        />
      );
    }
    return item.label;
  };

  const panelWidth =
    typeof popupMatchSelectWidth === 'number' ? Math.max(popupMatchSelectWidth, 240) : 280;

  const content = open ? (
    <div style={{ width: panelWidth }}>
      <SelectSearch<V, T, RecordType>
        {...rest}
        options={options}
        records={records}
        optionConfig={optionConfig}
        value={value}
        mode={mode}
        showSearchBar={showSearchBar}
        searchThreshold={searchThreshold}
        renderPanel={({ options: shown, searchInput, keyword }) => {
          const showSearch =
            showSearchBar === 'auto'
              ? !!rest.fetchOptions || mappedOptions.length > searchThreshold
              : showSearchBar;
          return (
            <div>
              {showSearch && (
                <>
                  <div style={{ padding: '4px 4px 0' }}>{searchInput}</div>
                  <Divider style={{ margin: '4px 0' }} />
                </>
              )}
              <div style={{ maxHeight: 280, overflowY: 'auto', padding: 4 }}>
                {shown.map((item, idx) => {
                  const checked = selectedValues.some(v => String(v) === String(item.value));
                  return (
                    <button
                      type="button"
                      key={String(item.value)}
                      disabled={item.disabled}
                      onClick={() => {
                        if (!isMultiple) {
                          onChange?.(item.value, item);
                          setOpen(false);
                          return;
                        }
                        const nextVals = checked
                          ? selectedValues.filter(v => String(v) !== String(item.value))
                          : [...selectedValues, item.value];
                        const nextOpts = nextVals
                          .map(v => optionMap.get(String(v)))
                          .filter(Boolean) as T[];
                        onChange?.(nextVals.length ? nextVals : undefined, nextOpts);
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '6px 8px',
                        border: 'none',
                        borderRadius: token.borderRadiusSM,
                        background: checked ? token.colorPrimaryBg : 'transparent',
                        color: checked ? token.colorPrimaryText : token.colorText,
                        cursor: item.disabled ? 'not-allowed' : 'pointer',
                        textAlign: 'left',
                        opacity: item.disabled ? 0.5 : 1
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>{renderItemContent(item, idx)}</div>
                      {checked && (
                        <CheckOutlined style={{ flexShrink: 0, color: token.colorPrimary }} />
                      )}
                    </button>
                  );
                })}
                {!shown.length && (
                  <div
                    style={{
                      padding: '16px 8px',
                      textAlign: 'center',
                      color: token.colorTextTertiary,
                      fontSize: token.fontSizeSM
                    }}
                  >
                    {keyword.trim() ? '无匹配选项' : '暂无数据'}
                  </div>
                )}
              </div>
              {addItem && (
                <>
                  <Divider style={{ margin: '4px 0' }} />
                  <Space align="center" style={{ padding: '4px 8px', lineHeight: '24px' }}>
                    <Typography.Link
                      onClick={() => {
                        setOpen(false);
                        addItem();
                      }}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      <PlusOutlined /> {addItemText}
                    </Typography.Link>
                  </Space>
                </>
              )}
            </div>
          );
        }}
      />
    </div>
  ) : null;

  return (
    <Popover
      open={disabled ? false : open}
      onOpenChange={next => {
        if (!disabled) setOpen(next);
      }}
      trigger="click"
      placement={placement}
      arrow={false}
      content={content}
      styles={{ container: { padding: 4 } }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center' }}>
        <FieldLabel
          label={label}
          value={summaryValue}
          variant={variant}
          size={lightSize}
          disabled={disabled}
          allowClear={Boolean(allowClear) && !disabled}
          onClear={() => onChange?.(undefined, undefined)}
          placeholder={rest.placeholder}
        />
      </span>
    </Popover>
  );
}

const SelectSearchLight = SelectSearchLightInner as <
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
>(
  props: SelectSearchLightProps<V, T, RecordType>
) => React.ReactElement | null;

export default SelectSearchLight;
