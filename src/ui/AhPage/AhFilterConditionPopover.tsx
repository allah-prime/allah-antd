import { CloseCircleFilled, CloseOutlined, FilterOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Input, Popover, Select } from 'antd';
import { useState } from 'react';
import type { IAhFilterField } from '../ahAntdTypes';
import AhFieldDropdown from './AhFieldDropdown';
import './filterBar.less';

type IValues = Record<string, unknown>;

type IControlProps = {
  field: IAhFilterField;
  value: unknown;
  onChange: (value: unknown) => void;
  /** chip 形态：整体作为触发器，展示「字段名 值 ▾」 */
  chip?: boolean;
};

export const FilterValueControl = ({ field, value, onChange, chip }: IControlProps) => (
  <AhFieldDropdown
    field={field}
    value={value}
    onChange={onChange}
    trigger={chip ? 'chip' : 'row'}
  />
);

type IChipsProps = {
  fields: IAhFilterField[];
  /** 条件行顺序（与弹层一一对应） */
  conditions: string[];
  values: IValues;
  onChange: (patch: IValues) => void;
};

/** 外露条件 chip：与弹层条件行一一对应（含值为「全部」的行） */
export const AhFilterChips = ({ fields, conditions, values, onChange }: IChipsProps) => (
  <>
    {conditions
      .map(name => fields.find(field => field.name === name))
      .filter((field): field is IAhFilterField => !!field)
      .map(field => (
        <FilterValueControl
          chip
          key={field.name}
          field={field}
          value={values[field.name]}
          onChange={next => onChange({ [field.name]: next })}
        />
      ))}
  </>
);

type IPopoverProps = {
  fields: IAhFilterField[];
  conditions: string[];
  values: IValues;
  onChange: (patch: IValues) => void;
  onConditionsChange: (next: string[]) => void;
};

/**
 * 「筛选 N个条件」按钮 + 条件弹层。
 * 行 = 字段 + 值；已占用字段不再出现在其他行的字段下拉；切换字段重置值；删除行同时清空其值。
 */
const AhFilterConditionPopover = ({
  fields,
  conditions,
  values,
  onChange,
  onConditionsChange
}: IPopoverProps) => {
  const [open, setOpen] = useState(false);
  const count = conditions.filter(Boolean).length;
  const hasBlankRow = conditions.includes('');

  const changeField = (index: number, next: string) => {
    const prev = conditions[index];
    if (prev) {
      onChange({ [prev]: undefined });
    }
    onConditionsChange(conditions.map((name, i) => (i === index ? next : name)));
  };

  const removeRow = (index: number) => {
    const prev = conditions[index];
    if (prev) {
      onChange({ [prev]: undefined });
    }
    onConditionsChange(conditions.filter((_, i) => i !== index));
  };

  const content = (
    <div className="ah-cond-pop" style={{ width: 520 }}>
      <div className="ah-cond-pop-head">
        <span className="ah-cond-pop-title">筛选</span>
        <CloseOutlined
          className="ah-cond-pop-close"
          aria-label="关闭"
          onClick={() => setOpen(false)}
        />
      </div>
      {conditions.map((name, index) => {
        const field = fields.find(item => item.name === name);
        return (
          <div className="ah-cond-row" key={name || `blank-${index}`}>
            <Select
              style={{ width: 170 }}
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="选择字段"
              value={name || undefined}
              options={fields
                .filter(item => item.name === name || !conditions.includes(item.name))
                .map(item => ({ label: item.label, value: item.name }))}
              onChange={next => changeField(index, next)}
            />
            <div className="ah-cond-row-value">
              {field ? (
                <FilterValueControl
                  field={field}
                  value={values[field.name]}
                  onChange={next => onChange({ [field.name]: next })}
                />
              ) : (
                <Input disabled />
              )}
            </div>
            <CloseCircleFilled
              className="ah-cond-row-remove"
              aria-label="删除筛选条件"
              title="删除当前筛选条件"
              onClick={() => removeRow(index)}
            />
          </div>
        );
      })}
      <Button
        type="primary"
        className="ah-cond-add"
        icon={<PlusOutlined />}
        disabled={hasBlankRow || conditions.length >= fields.length}
        onClick={() => onConditionsChange([...conditions, ''])}
      >
        添加筛选条件
      </Button>
    </div>
  );

  return (
    <Popover
      trigger="click"
      placement="bottomLeft"
      arrow
      open={open}
      onOpenChange={setOpen}
      content={content}
    >
      <button type="button" className={`ah-bar-btn${open ? ' ah-bar-btn-open' : ''}`}>
        <FilterOutlined />
        <span>筛选</span>
        {count > 0 && <span className="ah-bar-btn-count">{count}个条件</span>}
        <span className="ah-bar-btn-caret" />
      </button>
    </Popover>
  );
};

export default AhFilterConditionPopover;
