import type { ProFieldFCRenderProps, ProRenderFieldPropsType } from '@ant-design/pro-components';
import React from 'react';
import type { ISelectSearchProps, SelectOptionField } from '../interface/component';
import SelectSearch from './index';
import SelectSearchLight from './SelectSearchLight';

const readField = (row: any, field?: SelectOptionField<any, any>) => {
  if (field === undefined || row === undefined || row === null) return undefined;
  return typeof field === 'function' ? field(row) : row[field];
};

const renderSelectSearchInput = (_text: unknown, props: ProFieldFCRenderProps) => {
  const fieldProps = (props.fieldProps ?? {}) as ISelectSearchProps<any, any, any> & {
    placement?: any;
    variant?: 'outlined' | 'filled' | 'borderless';
  };
  if (props.light) {
    return (
      <SelectSearchLight
        {...fieldProps}
        label={props.label}
        variant={fieldProps.variant ?? 'outlined'}
      />
    );
  }
  return <SelectSearch {...fieldProps} />;
};

/**
 * 供 ProConfigProvider valueTypeMap 注册使用的自定义 valueType：
 * 注册后可在 BetaSchemaForm（JSON 配置模式）、LightFilter、QueryFilter、ProTable 中直接使用 `valueType: 'selectSearch'`。
 */
export const selectSearchValueTypeMap: Record<string, ProRenderFieldPropsType> = {
  selectSearch: {
    render: (text, props) => {
      if (text === undefined || text === null || text === '') {
        return <>-</>;
      }
      const fieldProps = (props.fieldProps ?? {}) as ISelectSearchProps<any, any, any>;
      const values = Array.isArray(text) ? text : [text];
      const labels = values.map(val => {
        if (fieldProps.records && fieldProps.optionConfig) {
          const cfg = fieldProps.optionConfig;
          const hit = fieldProps.records.find(row => {
            const rv = cfg.value !== undefined ? readField(row, cfg.value) : (row?.value ?? row?.id);
            return String(rv) === String(val);
          });
          if (hit) {
            return readField(hit, cfg.selectedLabel ?? cfg.title) ?? String(val);
          }
        }
        const hitOpt = fieldProps.options?.find(opt => String(opt.value) === String(val));
        if (hitOpt) {
          return hitOpt.selectedLabel ?? hitOpt.label ?? String(val);
        }
        return String(val);
      });
      return (
        <>
          {values.map((val, idx) => (
            <React.Fragment key={String(val)}>
              {idx > 0 && '，'}
              {labels[idx]}
            </React.Fragment>
          ))}
        </>
      );
    },
    formItemRender: renderSelectSearchInput
  }
};
