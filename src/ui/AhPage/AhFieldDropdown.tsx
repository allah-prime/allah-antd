import { CheckOutlined, FilterFilled, FilterOutlined } from '@ant-design/icons';
import { Button, Flex, Input, InputNumber, Popover, theme } from 'antd';
import { Fragment, useRef, useState, type CSSProperties } from 'react';
import type { IAhFilterField } from '../ahAntdTypes';
import SelectSearch from '../SelectSearch';
import AhDateFilterEditor from './AhDateFilterEditor';
import MultiValueActions from './AhMultiValueFilter';
import { getFilterOptions, isEmptyFilterValue } from './filterUtils';

type Props = {
  field: IAhFilterField;
  value: unknown;
  onChange: (value: unknown) => void;
  trigger: 'header' | 'chip' | 'row';
};

function ScalarEditor({ field, value, onChange }: Omit<Props, 'trigger'>) {
  const [draft, setDraft] = useState(String(value ?? ''));
  return (
    <form
      className="ah-field-editor"
      onSubmit={event => {
        event.preventDefault();
        onChange(draft === '' ? undefined : draft);
      }}
    >
      {field.type === 'number' ? (
        <InputNumber
          {...field.fieldProps}
          aria-label={field.label}
          stringMode
          autoFocus
          style={{ width: '100%' }}
          value={draft || null}
          onChange={next => setDraft(String(next ?? ''))}
        />
      ) : (
        <Input
          {...field.fieldProps}
          aria-label={field.label}
          placeholder="输入关键词"
          autoFocus
          allowClear
          value={draft}
          onChange={event => setDraft(event.target.value)}
        />
      )}
      <Flex justify="space-between">
        <Button
          type="text"
          size="small"
          disabled={isEmptyFilterValue(value)}
          onClick={() => onChange(undefined)}
        >
          清除
        </Button>
        <Button type="primary" size="small" htmlType="submit">
          确定
        </Button>
      </Flex>
    </form>
  );
}

export default function AhFieldDropdown({ field, value, onChange, trigger }: Props) {
  const { token } = theme.useToken();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const active = !isEmptyFilterValue(value);
  const multiple = field.type === 'multiSelect';
  const menu = !field.type || field.type === 'select' || multiple;
  const selected: (string | number)[] = !active
    ? []
    : Array.isArray(value)
      ? value
      : typeof value === 'number' || typeof value === 'string'
        ? [value]
        : [];
  const options = new Map(getFilterOptions(field).map(option => [option.value, option]));
  if (menu) {
    for (const key of selected) {
      if (!options.has(key)) options.set(key, { value: key, label: String(key) });
    }
  }
  const searchOptions = [...options.values()].map(option => ({
    ...option,
    key: JSON.stringify(option.value),
    value: JSON.stringify(option.value),
    text: String(option.value)
  }));
  const optionValues = new Map([...options.keys()].map(key => [JSON.stringify(key), key]));
  const range = value as { startDay?: string; endDay?: string } | undefined;
  let summary: React.ReactNode = '全部';
  if (active) {
    if (menu)
      summary = selected.map((key, index) => (
        <Fragment key={`${typeof key}:${key}`}>
          {index > 0 && '，'}
          {options.get(key)?.label}
        </Fragment>
      ));
    else if (field.type === 'dateRange')
      summary = [range?.startDay, range?.endDay].filter(Boolean).join(' 至 ');
    else summary = String(value);
  }
  const commit = (next: unknown, close = true) => {
    if (close) {
      setOpen(false);
      ref.current?.focus();
    }
    onChange(next);
  };
  const isDate = field.type === 'date' || field.type === 'month' || field.type === 'dateRange';
  if (isDate && trigger === 'row') {
    return <AhDateFilterEditor field={field} value={value} onChange={onChange} width="100%" />;
  }
  const popup = (
    <div
      className={menu ? 'ah-menu ah-field-menu' : 'ah-menu'}
      style={
        menu
          ? ({
              '--ah-filter-selected-bg': token.colorPrimaryBg,
              '--ah-filter-selected-text': token.colorPrimaryText,
              '--ah-filter-search-bg': token.colorFillQuaternary,
              '--ah-filter-border': token.colorBorderSecondary
            } as CSSProperties)
          : undefined
      }
      role="dialog"
      aria-label={`${field.label}筛选`}
      onClick={event => event.stopPropagation()}
      onKeyDown={event => {
        event.stopPropagation();
        if (event.key === 'Escape') {
          setOpen(false);
          ref.current?.focus();
        }
      }}
    >
      {menu
        ? open && (
            <SelectSearch
              options={searchOptions}
              mode={multiple ? 'multiple' : undefined}
              renderPanel={({ options: shown, searchInput, keyword }) => {
                const visibleOptions = shown.flatMap(option => {
                  const key = optionValues.get(option.value);
                  return key === undefined ? [] : [{ ...option, key }];
                });
                const shownKeys = new Set(visibleOptions.map(option => option.key));
                const allShown =
                  shownKeys.size > 0 && [...shownKeys].every(key => selected.includes(key));
                const toggleShown = () => {
                  const next = allShown
                    ? selected.filter(key => !shownKeys.has(key))
                    : [...new Set([...selected, ...shownKeys])];
                  commit(next.length ? next : undefined, false);
                };
                return (
                  <>
                    <Flex vertical gap={8} className="ah-field-menu-head">
                      <span className="ah-field-menu-title">{field.label}</span>
                      {(options.size > (field.searchThreshold ?? 8) || field.headerColumn) && (
                        <div className="ah-field-menu-search">{searchInput}</div>
                      )}
                    </Flex>
                    <div className="ah-menu-list">
                      {visibleOptions.map(option => {
                        const { key } = option;
                        const checked = selected.includes(key);
                        return (
                          <button
                            type="button"
                            key={option.value}
                            aria-pressed={checked}
                            className={
                              checked
                                ? 'ah-menu-item ah-field-option ah-menu-item-active'
                                : 'ah-menu-item ah-field-option'
                            }
                            onClick={() => {
                              if (!multiple) {
                                commit(checked ? undefined : key);
                                return;
                              }
                              const next = checked
                                ? selected.filter(value => value !== key)
                                : [...selected, key];
                              commit(next.length ? next : undefined, false);
                            }}
                          >
                            {multiple && (
                              <span className="ah-field-menu-check" aria-hidden="true">
                                {checked && <CheckOutlined />}
                              </span>
                            )}
                            <span className="ah-menu-item-name">{option.label}</span>
                            {option.color && (
                              <i
                                className="ah-menu-dot"
                                aria-hidden="true"
                                style={{ background: option.color }}
                              />
                            )}
                            {!multiple && checked && <CheckOutlined aria-hidden="true" />}
                          </button>
                        );
                      })}
                      {!visibleOptions.length && (
                        <div className="ah-menu-empty">
                          {keyword.trim() ? '无匹配选项' : '暂无选项'}
                        </div>
                      )}
                    </div>
                    {multiple && (
                      <MultiValueActions
                        count={selected.length}
                        bulk={!!field.headerColumn}
                        allShown={allShown}
                        empty={!visibleOptions.length}
                        searching={!!keyword.trim()}
                        toggle={toggleShown}
                      />
                    )}
                  </>
                );
              }}
            />
          )
        : field.type === 'number' || field.type === 'input'
          ? open && (
              <ScalarEditor
                key={JSON.stringify(value)}
                field={field}
                value={value}
                onChange={commit}
              />
            )
          : open && (
              <AhDateFilterEditor
                defaultOpen
                field={field}
                value={value}
                width={field.type === 'dateRange' ? 260 : 180}
                onChange={commit}
              />
            )}
    </div>
  );
  const attrs = { ref, 'aria-expanded': open, 'aria-haspopup': 'dialog' as const };
  return (
    <Popover
      placement={trigger === 'header' ? 'bottomRight' : 'bottomLeft'}
      trigger="click"
      arrow={false}
      open={open}
      onOpenChange={setOpen}
      content={popup}
      styles={menu ? { container: { padding: 0 } } : undefined}
    >
      {trigger === 'header' ? (
        <Button
          {...attrs}
          size="small"
          color={active ? 'primary' : 'default'}
          variant="text"
          aria-label={`${field.label}筛选${active ? '，已筛选' : ''}`}
          icon={active ? <FilterFilled /> : <FilterOutlined />}
          onClick={event => event.stopPropagation()}
          onKeyDown={event => event.stopPropagation()}
        />
      ) : (
        <button
          {...attrs}
          type="button"
          className={trigger === 'chip' ? 'ah-chip-btn' : 'ah-menu-block'}
        >
          {trigger === 'chip' && <span className="ah-filter-chip-label">{field.label}</span>}
          <span className={trigger === 'chip' ? 'ah-chip-btn-value' : undefined}>{summary}</span>
          <span className="ah-bar-btn-caret" />
        </button>
      )}
    </Popover>
  );
}
