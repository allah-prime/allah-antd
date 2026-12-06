import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Divider, Input, Select, Space, Spin, Tag, Typography } from 'antd';
import debounce from 'lodash/debounce';
import React, { useEffect } from 'react';
import type {
  ISelectOptionConfig,
  ISelectOptionTag,
  ISelectSearchOption,
  ISelectSearchProps,
  SelectOptionField,
  SelectSearchValue
} from '../interface/component';
import SelectOptionItem from './SelectOptionItem';

const TAG_STYLE = { marginInlineEnd: 0 } as const;

const toSearchable = (val: unknown): string => {
  if (typeof val === 'string' || typeof val === 'number') {
    return String(val).toLowerCase();
  }
  return '';
};

const readField = <R,>(row: any, field?: SelectOptionField<any, R>): R | undefined => {
  if (field === undefined || row === undefined || row === null) {
    return undefined;
  }
  return typeof field === 'function' ? field(row) : row[field];
};

const isOptionTag = (val: unknown): val is ISelectOptionTag => {
  return (
    typeof val === 'object' &&
    val !== null &&
    !React.isValidElement(val) &&
    'text' in val
  );
};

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

const buildSearchText = (row: any, config: ISelectOptionConfig<any, any>): string => {
  if (typeof config.searchFields === 'function') {
    return config.searchFields(row) || '';
  }
  if (Array.isArray(config.searchFields)) {
    return config.searchFields
      .map(key => {
        const v = row?.[key];
        return v === undefined || v === null ? '' : String(v);
      })
      .filter(Boolean)
      .join(' ');
  }
  const parts = [
    readField(row, config.code),
    readField(row, config.title),
    readField(row, config.description)
  ];
  return parts.map(toSearchable).filter(Boolean).join(' ');
};

function defaultFilterOption<V extends SelectSearchValue, T extends ISelectSearchOption<V, any>>(
  query: string,
  item: T
): boolean {
  return (
    toSearchable(item.label).includes(query) ||
    toSearchable(item.selectedLabel).includes(query) ||
    toSearchable(item.searchText).includes(query) ||
    toSearchable(item.text).includes(query) ||
    toSearchable(item.description).includes(query) ||
    String(item.value).toLowerCase().includes(query)
  );
}

function SelectSearchInner<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
>({
  options = [],
  records,
  optionConfig,
  fetchOptions,
  fetchByValue,
  debounceTimeout = 800,
  refreshDepend = [],
  addItem,
  addItemText = '创建新的选项',
  optionRender,
  labelRender,
  filterOption,
  itemRender,
  showSearchBar = 'auto',
  searchThreshold = 6,
  searchPlaceholder = '搜索',
  onChange,
  selectProps,
  renderPanel,
  placeholder,
  value,
  mode,
  allowClear,
  disabled,
  size,
  className,
  style,
  popupMatchSelectWidth,
  'data-testid': dataTestId,
  'aria-label': ariaLabel
}: ISelectSearchProps<V, T, RecordType>) {
  const [fetchedOptions, setFetchedOptions] = React.useState<T[]>([]);
  // 缓存已选/反查到的选项，避免异步模式下重新拉取列表后丢失已选值的 label
  const [selectedCache, setSelectedCache] = React.useState<T[]>([]);
  const [fetching, setFetching] = React.useState(false);
  const [keyword, setKeyword] = React.useState('');
  const fetchRef = React.useRef(0);
  // 空关键字请求成功的默认列表缓存：展开下拉时直接回显，避免「旧数据 → 加载 → 新数据」的闪烁
  const defaultCacheRef = React.useRef<T[] | null>(null);
  // 在途请求的搜索关键字，用于展开时判断默认列表是否已在路上
  const inFlightSearchRef = React.useRef<string | null>(null);
  const fetchOptionsRef = React.useRef(fetchOptions);
  fetchOptionsRef.current = fetchOptions;
  const fetchByValueRef = React.useRef(fetchByValue);
  fetchByValueRef.current = fetchByValue;
  // 已触发过反查的 value，避免重复请求
  const fetchingValuesRef = React.useRef<Set<string>>(new Set());

  const isAsync = !!fetchOptions;

  // 若传入 records + optionConfig，自动声明式映射为标准选项列表
  const mappedOptions = React.useMemo<T[]>(() => {
    if (!records || !optionConfig) {
      return options;
    }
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
      const isDisabled =
        optionConfig.disabled !== undefined ? Boolean(readField(row, optionConfig.disabled)) : undefined;
      return {
        value: val as V,
        label: title,
        selectedLabel: selected,
        disabled: isDisabled,
        searchText: buildSearchText(row, optionConfig),
        data: row
      } as T;
    });
  }, [records, optionConfig, options]);

  /**
   * 发起一次请求。fetchMode 决定加载态的表现：
   * - load：关键字搜索，保留旧列表原地替换，仅显示 Spin
   * - reset：默认列表加载（挂载/refreshDepend/展开但无缓存），清空列表进入加载态
   * - silent：展开时的静默刷新，不清空不显示 Spin，返回后原地更新
   */
  const runFetch = React.useCallback(
    (search: string, fetchMode: 'load' | 'reset' | 'silent' = 'load') => {
      const fetcher = fetchOptionsRef.current;
      if (!fetcher) {
        return;
      }
      fetchRef.current += 1;
      const fetchId = fetchRef.current;
      inFlightSearchRef.current = search;
      if (fetchMode !== 'silent') {
        setFetching(true);
        if (fetchMode === 'reset') {
          setFetchedOptions([]);
        }
      }
      fetcher(search)
        .then(newOptions => {
          if (fetchId !== fetchRef.current) {
            // for fetch callback order
            return;
          }
          inFlightSearchRef.current = null;
          setFetchedOptions(newOptions || []);
          if (fetchMode !== 'silent') {
            setFetching(false);
          }
          if (search === '') {
            defaultCacheRef.current = newOptions || [];
          }
        })
        .catch(() => {
          if (fetchId !== fetchRef.current) {
            return;
          }
          inFlightSearchRef.current = null;
          if (fetchMode !== 'silent') {
            setFetching(false);
          }
        });
    },
    []
  );

  const debounceFetcher = React.useMemo(
    () => debounce((search: string) => runFetch(search, 'load'), debounceTimeout),
    [debounceTimeout, runFetch]
  );

  useEffect(() => {
    return () => {
      debounceFetcher.cancel();
    };
  }, [debounceFetcher]);

  // 异步模式下挂载及依赖变化时预载默认列表
  useEffect(() => {
    if (fetchOptionsRef.current) {
      runFetch('', 'reset');
    }
  }, refreshDepend);

  const allKnownOptions = React.useMemo(() => {
    const map = new Map<string, T>();
    const append = (list: T[]) => {
      list.forEach(item => {
        const key = String(item.value);
        if (!map.has(key)) {
          map.set(key, item);
        }
      });
    };
    if (isAsync) {
      append(fetchedOptions);
    }
    append(mappedOptions);
    append(selectedCache);
    return map;
  }, [isAsync, fetchedOptions, mappedOptions, selectedCache]);

  const renderOptions = React.useMemo(() => {
    if (!isAsync) {
      const query = keyword.trim().toLowerCase();
      if (!query) return mappedOptions;
      return mappedOptions.filter(item =>
        filterOption ? filterOption(query, item) : defaultFilterOption(query, item)
      );
    }
    return [...allKnownOptions.values()];
  }, [isAsync, mappedOptions, keyword, filterOption, allKnownOptions]);

  // 默认值回显：异步模式下 value 在当前列表里解析不了时，通过 fetchByValue 反查 label
  useEffect(() => {
    if (!isAsync || !fetchByValueRef.current) {
      return;
    }
    if (value === undefined || value === null || value === '') {
      return;
    }
    const values = (Array.isArray(value) ? value : [value]).filter(
      v => v !== '' && v !== undefined && v !== null
    ) as V[];
    if (!values.length) {
      return;
    }
    const missing = values.filter(
      v => !allKnownOptions.has(String(v)) && !fetchingValuesRef.current.has(String(v))
    );
    if (!missing.length) {
      return;
    }
    missing.forEach(v => fetchingValuesRef.current.add(String(v)));
    fetchByValueRef
      .current(missing)
      .then(opts => {
        setSelectedCache(prev => {
          const map = new Map(prev.map(item => [String(item.value), item]));
          (opts || []).forEach(item => map.set(String(item.value), item));
          return [...map.values()];
        });
      })
      .catch(() => {
        missing.forEach(v => fetchingValuesRef.current.delete(String(v)));
      });
  }, [value, allKnownOptions, isAsync]);

  const handleChange = (val: V | V[] | undefined, opt: T | T[] | undefined) => {
    onChange?.(val, opt);
    const list = Array.isArray(opt) ? opt : opt ? [opt] : [];
    setSelectedCache(list.filter(Boolean));
  };

  const handleOpenChange = (nextOpen: boolean) => {
    selectProps?.onOpenChange?.(nextOpen);
    if (!nextOpen) {
      if (!isAsync && keyword) {
        setKeyword('');
      }
      return;
    }
    if (isAsync) {
      // 展开时清空残留关键字；默认列表有缓存则立即回显并静默刷新，无缓存才进入加载态
      setKeyword('');
      if (!defaultCacheRef.current) {
        if (inFlightSearchRef.current !== '') {
          runFetch('', 'reset');
        }
        return;
      }
      setFetchedOptions(defaultCacheRef.current);
      if (inFlightSearchRef.current !== '') {
        runFetch('', 'silent');
      }
    }
  };

  const shouldShowSearchBar =
    showSearchBar === 'auto'
      ? !!renderPanel || isAsync || mappedOptions.length > searchThreshold
      : showSearchBar;

  const searchInput = (
    <Input
      prefix={<SearchOutlined />}
      variant="borderless"
      placeholder={searchPlaceholder}
      aria-label="搜索选项"
      allowClear
      suffix={isAsync && fetching ? <Spin size="small" /> : undefined}
      value={keyword}
      onKeyDown={event => {
        // 阻止事件冒泡给 Select 触发意外的选中或关闭
        event.stopPropagation();
      }}
      onChange={event => {
        const searchValue = event.target.value;
        setKeyword(searchValue);
        if (isAsync) debounceFetcher(searchValue);
      }}
    />
  );

  const hasSelectedLabel = React.useMemo(
    () =>
      mappedOptions.some(item => item.selectedLabel !== undefined) ||
      fetchedOptions.some(item => item.selectedLabel !== undefined) ||
      selectedCache.some(item => item.selectedLabel !== undefined),
    [mappedOptions, fetchedOptions, selectedCache]
  );

  if (renderPanel) return renderPanel({ options: renderOptions, searchInput, keyword });

  const renderByConfig = optionConfig
    ? (oriOption: { data: T }) => {
        const opt = oriOption.data;
        const row = opt.data !== undefined ? opt.data : opt;
        return (
          <SelectOptionItem
            code={readField(row, optionConfig.code)}
            title={readField(row, optionConfig.title) ?? opt.label}
            tag={optionConfig.tag ? renderSlot(optionConfig.tag(row)) : undefined}
            extra={
              optionConfig.extra !== undefined
                ? renderSlot(readField(row, optionConfig.extra as any))
                : undefined
            }
            description={readField(row, optionConfig.description)}
          />
        );
      }
    : undefined;

  const resolvedOptionRender = optionRender
    ? (oriOption: { data: T }, info: { index: number }) => optionRender(oriOption.data, info)
    : renderByConfig
      ? renderByConfig
      : itemRender
        ? (oriOption: { data: T }, info: { index: number }) => itemRender(oriOption.data, info.index)
        : selectProps?.optionRender;

  const resolvedLabelRender =
    labelRender || hasSelectedLabel
      ? (raw: { label: React.ReactNode; value: string | number }) => {
          const opt = allKnownOptions.get(String(raw.value));
          if (labelRender) {
            return labelRender(opt, { label: raw.label, value: raw.value as V });
          }
          return opt?.selectedLabel ?? opt?.label ?? raw.label;
        }
      : selectProps?.labelRender;

  const mergedStyle =
    selectProps?.style || style ? { ...selectProps?.style, ...style } : undefined;
  const mergedClassName = [selectProps?.className, className].filter(Boolean).join(' ') || undefined;

  return (
    <Select
      {...selectProps}
      style={mergedStyle}
      className={mergedClassName}
      placeholder={placeholder ?? selectProps?.placeholder ?? '请选择'}
      onChange={handleChange as any}
      value={value}
      mode={mode}
      allowClear={allowClear ?? selectProps?.allowClear}
      disabled={disabled ?? selectProps?.disabled}
      size={size ?? selectProps?.size}
      popupMatchSelectWidth={popupMatchSelectWidth ?? selectProps?.popupMatchSelectWidth}
      data-testid={dataTestId}
      aria-label={ariaLabel}
      options={renderOptions}
      optionRender={resolvedOptionRender as any}
      labelRender={resolvedLabelRender as any}
      notFoundContent={
        isAsync && fetching ? <Spin size="small" /> : selectProps?.notFoundContent
      }
      onOpenChange={handleOpenChange}
      popupRender={menu => {
        const inner = selectProps?.popupRender ? selectProps.popupRender(menu) : menu;
        return (
          <>
            {shouldShowSearchBar && (
              <>
                {searchInput}
                <Divider style={{ margin: '4px 0' }} />
              </>
            )}
            {inner}
            {addItem && (
              <>
                <Divider style={{ margin: '4px 0' }} />
                <Space align="center" style={{ padding: '4px 8px', lineHeight: '24px' }}>
                  <Typography.Link onClick={addItem} style={{ whiteSpace: 'nowrap' }}>
                    <PlusOutlined /> {addItemText}
                  </Typography.Link>
                </Space>
              </>
            )}
          </>
        );
      }}
    />
  );
}

type SelectSearchComponent = (<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
>(
  props: ISelectSearchProps<V, T, RecordType>
) => React.ReactElement | null) & {
  OptionItem: typeof SelectOptionItem;
};

const SelectSearch = SelectSearchInner as SelectSearchComponent;
SelectSearch.OptionItem = SelectOptionItem;

export { default as ProFormSelectSearch } from './ProFormSelectSearch';
export type { ProFormSelectSearchProps } from './ProFormSelectSearch';
export { default as SelectSearchLight } from './SelectSearchLight';
export type { SelectSearchLightProps } from './SelectSearchLight';
export { selectSearchValueTypeMap } from './valueTypeMap';
export { SelectOptionItem };
export type { SelectOptionItemProps } from './SelectOptionItem';
export default SelectSearch;
