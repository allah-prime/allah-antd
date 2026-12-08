import { theme } from 'antd';
import React from 'react';
import AhAntdConfig from '../utils/AhAntdConfig';
import { formatDecimal, isNegativeDecimal, type IFormatDecimalOptions } from './format';

export interface IAhNumberProps extends Omit<IFormatDecimalOptions, 'emptyText'> {
  /** 数值（推荐服务端字符串，保留完整精度） */
  value?: string | number | null;
  /** 前缀节点 */
  prefix?: React.ReactNode;
  /** 后缀节点（如 '%'、' 件'） */
  suffix?: React.ReactNode;
  /** 空值展示内容，默认 '—' */
  emptyText?: React.ReactNode;
  /** 是否在负数时使用语义错误色，默认 false */
  colorize?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const AhNumber: React.FC<IAhNumberProps> = ({
  value,
  minDecimals,
  maxDecimals,
  trimTrailingZeros,
  thousandSeparator,
  prefix,
  suffix,
  emptyText,
  colorize = false,
  className,
  style
}) => {
  const { token } = theme.useToken();
  const cfg = AhAntdConfig.getNumberConfig();
  const resolvedMinDecimals = minDecimals ?? cfg.minDecimals ?? 0;
  const resolvedMaxDecimals = maxDecimals ?? cfg.maxDecimals;
  const resolvedTrim = trimTrailingZeros ?? cfg.trimTrailingZeros ?? true;
  const resolvedThousand = thousandSeparator ?? cfg.thousandSeparator ?? true;
  const resolvedEmpty = emptyText !== undefined ? emptyText : (cfg.emptyText ?? '—');

  const isEmpty = value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
  const negative = !isEmpty && colorize && isNegativeDecimal(value, resolvedMaxDecimals);

  const mergedClassName = className ? `ah-number ${className}` : 'ah-number';
  const mergedStyle: React.CSSProperties = {
    fontVariantNumeric: 'tabular-nums',
    ...(negative ? { color: token.colorError } : undefined),
    ...style
  };

  if (isEmpty) {
    return (
      <span className={mergedClassName} style={mergedStyle}>
        {resolvedEmpty}
      </span>
    );
  }

  const text = formatDecimal(value, {
    minDecimals: resolvedMinDecimals,
    maxDecimals: resolvedMaxDecimals,
    trimTrailingZeros: resolvedTrim,
    thousandSeparator: resolvedThousand
  });

  return (
    <span className={mergedClassName} style={mergedStyle}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
};

export default AhNumber;
