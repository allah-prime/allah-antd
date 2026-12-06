import { ProForm, type ProFormItemProps } from '@ant-design/pro-components';
import React from 'react';
import type {
  ISelectSearchOption,
  ISelectSearchProps,
  SelectSearchValue
} from '../interface/component';
import SelectSearch from './index';

export interface ProFormSelectSearchProps<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
> extends Omit<ProFormItemProps, 'fieldProps' | 'children' | 'allowClear'> {
  /** 透传给底层 SelectSearch 的属性（支持 options / records + optionConfig / fetchOptions 等） */
  fieldProps?: Omit<ISelectSearchProps<V, T, RecordType>, 'value'>;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: ISelectSearchProps<V, T, RecordType>['allowClear'];
  mode?: ISelectSearchProps<V, T, RecordType>['mode'];
}

interface FieldBridgeProps<
  V extends SelectSearchValue,
  T extends ISelectSearchOption<V, any>,
  RecordType
> {
  value?: V | V[];
  onChange?: (value: V | V[] | undefined) => void;
  fieldProps?: Omit<ISelectSearchProps<V, T, RecordType>, 'value'>;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: ISelectSearchProps<V, T, RecordType>['allowClear'];
  mode?: ISelectSearchProps<V, T, RecordType>['mode'];
}

function SelectSearchField<
  V extends SelectSearchValue,
  T extends ISelectSearchOption<V, any>,
  RecordType
>({
  value,
  onChange,
  fieldProps,
  placeholder,
  disabled,
  allowClear,
  mode
}: FieldBridgeProps<V, T, RecordType>) {
  const { onChange: userOnChange, ...restFieldProps } = fieldProps ?? {};
  return (
    <SelectSearch<V, T, RecordType>
      {...restFieldProps}
      value={value}
      placeholder={placeholder ?? restFieldProps.placeholder}
      disabled={disabled ?? restFieldProps.disabled}
      allowClear={allowClear ?? restFieldProps.allowClear}
      mode={mode ?? restFieldProps.mode}
      onChange={(nextVal, opt) => {
        onChange?.(nextVal);
        userOnChange?.(nextVal, opt);
      }}
    />
  );
}

function ProFormSelectSearchInner<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
>({
  fieldProps,
  placeholder,
  disabled,
  allowClear,
  mode,
  ...formItemProps
}: ProFormSelectSearchProps<V, T, RecordType>) {
  return (
    <ProForm.Item {...formItemProps}>
      <SelectSearchField<V, T, RecordType>
        fieldProps={fieldProps}
        placeholder={placeholder}
        disabled={disabled}
        allowClear={allowClear}
        mode={mode}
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
