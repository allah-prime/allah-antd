import type { ProFieldFCRenderProps, ProRenderFieldPropsType } from '@ant-design/pro-components';
import { InputNumber, type InputNumberProps } from 'antd';
import React from 'react';
import { selectSearchValueTypeMap } from '../SelectSearch/valueTypeMap';
import AhNumber, { type IAhNumberProps } from './AhNumber';
import AhMoney, { type IAhMoneyProps } from './index';

export type AhValueType =
  | 'ahMoney'
  | 'ahPrice'
  | 'ahNumber'
  | 'ahQty'
  | 'ahPercent'
  | 'selectSearch';

type MoneyFieldProps = Partial<IAhMoneyProps> & Omit<InputNumberProps<string>, 'value' | 'onChange'>;
type NumberFieldProps = Partial<IAhNumberProps> & Omit<InputNumberProps<string>, 'value' | 'onChange'>;

function pickDisplayProps<T extends Record<string, any>>(fp: T): T {
  const {
    value: _v,
    defaultValue: _dv,
    onChange: _oc,
    onBlur: _ob,
    onFocus: _of,
    id: _id,
    placeholder: _ph,
    ...rest
  } = fp;
  return rest as T;
}

function stripPercentSuffix(value: unknown): string | number | null | undefined {
  if (typeof value !== 'string') return value as number | null | undefined;
  const trimmed = value.trim();
  return trimmed.endsWith('%') ? trimmed.slice(0, -1).trim() : trimmed;
}

function renderStringInputNumber(
  props: ProFieldFCRenderProps,
  extra?: Partial<InputNumberProps<string>>
): React.ReactElement {
  const fp = (props.fieldProps ?? {}) as InputNumberProps<string>;
  return (
    <InputNumber<string>
      stringMode
      {...extra}
      {...fp}
      style={{ width: '100%', ...fp.style }}
    />
  );
}

/**
 * 金额、单价、数量、普通数字、百分比的 ProComponents 自定义 valueTypeMap。
 * 注册到 ProConfigProvider 后，ProTable / AhProTable / AhPageContent / BetaSchemaForm
 * 可直接声明 valueType: 'ahMoney' | 'ahPrice' | 'ahNumber' | 'ahQty' | 'ahPercent'。
 */
export const moneyValueTypeMap: Record<string, ProRenderFieldPropsType> = {
  ahMoney: {
    render: (text, props) => {
      const fp = pickDisplayProps((props.fieldProps ?? {}) as MoneyFieldProps);
      return <AhMoney {...fp} value={text as string | number | null | undefined} />;
    },
    formItemRender: (_text, props) => renderStringInputNumber(props)
  },
  ahPrice: {
    render: (text, props) => {
      const fp = pickDisplayProps((props.fieldProps ?? {}) as MoneyFieldProps);
      return <AhMoney {...fp} value={text as string | number | null | undefined} />;
    },
    formItemRender: (_text, props) => renderStringInputNumber(props)
  },
  ahNumber: {
    render: (text, props) => {
      const fp = pickDisplayProps((props.fieldProps ?? {}) as NumberFieldProps);
      return <AhNumber {...fp} value={text as string | number | null | undefined} />;
    },
    formItemRender: (_text, props) => renderStringInputNumber(props)
  },
  ahQty: {
    render: (text, props) => {
      const fp = pickDisplayProps((props.fieldProps ?? {}) as NumberFieldProps);
      return <AhNumber {...fp} value={text as string | number | null | undefined} />;
    },
    formItemRender: (_text, props) => renderStringInputNumber(props)
  },
  ahPercent: {
    render: (text, props) => {
      const fp = pickDisplayProps((props.fieldProps ?? {}) as NumberFieldProps);
      return (
        <AhNumber
          suffix="%"
          {...fp}
          value={stripPercentSuffix(text)}
        />
      );
    },
    formItemRender: (_text, props) => renderStringInputNumber(props, { suffix: '%' })
  }
};

/** @allahjs/antd 统一自定义 valueTypeMap 集合 */
export const ahValueTypeMap: Record<string, ProRenderFieldPropsType> = {
  ...selectSearchValueTypeMap,
  ...moneyValueTypeMap
};
