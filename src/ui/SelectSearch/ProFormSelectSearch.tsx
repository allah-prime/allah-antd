import { ProForm, type ProFormItemProps } from '@ant-design/pro-components';
import type { SizeType } from 'antd/lib/config-provider/SizeContext';
import type { TooltipPlacement } from 'antd/lib/tooltip';
import React from 'react';
import type {
  ISelectSearchOption,
  ISelectSearchProps,
  SelectSearchValue
} from '../interface/component';
import SelectSearch from './index';
import SelectSearchLight from './SelectSearchLight';

export interface ProFormSelectSearchProps<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
> extends Omit<ProFormItemProps, 'fieldProps' | 'children' | 'allowClear'> {
  /** 透传给底层 SelectSearch 的属性（支持 options / records + optionConfig / fetchOptions 等） */
  fieldProps?: Omit<ISelectSearchProps<V, T, RecordType>, 'value'> & {
    placement?: TooltipPlacement;
    variant?: 'outlined' | 'filled' | 'borderless';
  };
  /** 兼容 LightFilter 外露项自动注入的轻量模式属性 */
  proFieldProps?: {
    light?: boolean;
    label?: React.ReactNode;
    variant?: 'outlined' | 'filled' | 'borderless';
    [key: string]: unknown;
  };
  placeholder?: string;
  disabled?: boolean;
  allowClear?: ISelectSearchProps<V, T, RecordType>['allowClear'];
  mode?: ISelectSearchProps<V, T, RecordType>['mode'];
  variant?: 'outlined' | 'filled' | 'borderless';
  lightSize?: SizeType;
}

interface FieldBridgeProps<
  V extends SelectSearchValue,
  T extends ISelectSearchOption<V, any>,
  RecordType
> {
  value?: V | V[];
  onChange?: (value: V | V[] | undefined) => void;
  fieldProps?: ProFormSelectSearchProps<V, T, RecordType>['fieldProps'];
  proFieldProps?: ProFormSelectSearchProps<V, T, RecordType>['proFieldProps'];
  label?: React.ReactNode;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: ISelectSearchProps<V, T, RecordType>['allowClear'];
  mode?: ISelectSearchProps<V, T, RecordType>['mode'];
  variant?: 'outlined' | 'filled' | 'borderless';
  lightSize?: SizeType;
}

function SelectSearchField<
  V extends SelectSearchValue,
  T extends ISelectSearchOption<V, any>,
  RecordType
>({
  value,
  onChange,
  fieldProps,
  proFieldProps,
  label,
  placeholder,
  disabled,
  allowClear,
  mode,
  variant,
  lightSize
}: FieldBridgeProps<V, T, RecordType>) {
  const {
    onChange: userOnChange,
    placement,
    variant: fieldVariant,
    ...restFieldProps
  } = fieldProps ?? {};

  const handleChange: ISelectSearchProps<V, T, RecordType>['onChange'] = (nextVal, opt) => {
    onChange?.(nextVal);
    userOnChange?.(nextVal, opt);
  };

  if (proFieldProps?.light) {
    return (
      <SelectSearchLight<V, T, RecordType>
        {...restFieldProps}
        value={value}
        label={proFieldProps.label ?? label}
        variant={proFieldProps.variant ?? variant ?? fieldVariant ?? 'outlined'}
        lightSize={lightSize}
        placement={placement}
        placeholder={placeholder ?? restFieldProps.placeholder}
        disabled={disabled ?? restFieldProps.disabled}
        allowClear={allowClear ?? restFieldProps.allowClear}
        mode={mode ?? restFieldProps.mode}
        onChange={handleChange}
      />
    );
  }

  return (
    <SelectSearch<V, T, RecordType>
      {...restFieldProps}
      value={value}
      placeholder={placeholder ?? restFieldProps.placeholder}
      disabled={disabled ?? restFieldProps.disabled}
      allowClear={allowClear ?? restFieldProps.allowClear}
      mode={mode ?? restFieldProps.mode}
      onChange={handleChange}
    />
  );
}

function ProFormSelectSearchInner<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
>({
  fieldProps,
  proFieldProps,
  label,
  placeholder,
  disabled,
  allowClear,
  mode,
  variant,
  lightSize,
  ...formItemProps
}: ProFormSelectSearchProps<V, T, RecordType>) {
  const isLight = Boolean(proFieldProps?.light);
  return (
    <ProForm.Item
      {...formItemProps}
      label={isLight ? undefined : label}
      noStyle={isLight ? true : formItemProps.noStyle}
    >
      <SelectSearchField<V, T, RecordType>
        fieldProps={fieldProps}
        proFieldProps={proFieldProps}
        label={label}
        placeholder={placeholder}
        disabled={disabled}
        allowClear={allowClear}
        mode={mode}
        variant={variant}
        lightSize={lightSize}
      />
    </ProForm.Item>
  );
}

const ProFormSelectSearch = ProFormSelectSearchInner as <
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
>(
  props: ProFormSelectSearchProps<V, T, RecordType>
) => React.ReactElement | null;

export default ProFormSelectSearch;
