import { theme } from 'antd';
import React from 'react';
import AhAntdConfig from '../utils/AhAntdConfig';
import { formatMoney, isNegativeDecimal, type IFormatMoneyOptions } from './format';

export interface IAhMoneyProps extends Omit<IFormatMoneyOptions, 'emptyText'> {
  /** 金额值（推荐服务端字符串，不丢精度） */
  value?: string | number | null;
  /** 空值展示内容，默认 '—' */
  emptyText?: React.ReactNode;
  /** 是否在负数时使用语义错误色，默认 false */
  colorize?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const AhMoney: React.FC<IAhMoneyProps> = ({
  value,
  symbol,
  currency,
  minDecimals,
  maxDecimals,
  trimTrailingZeros,
  thousandSeparator,
  emptyText,
  colorize = false,
  className,
  style
}) => {
  const { token } = theme.useToken();
  const cfg = AhAntdConfig.getMoneyConfig();
  const resolvedMinDecimals = minDecimals ?? cfg.minDecimals ?? 2;
  const resolvedMaxDecimals = maxDecimals ?? cfg.maxDecimals;
  const resolvedTrim = trimTrailingZeros ?? cfg.trimTrailingZeros ?? true;
  const resolvedThousand = thousandSeparator ?? cfg.thousandSeparator ?? true;
  const resolvedSymbol = symbol !== undefined ? symbol : (cfg.symbol ?? false);
  const resolvedCurrency = currency ?? cfg.currency;
  const resolvedEmpty = emptyText !== undefined ? emptyText : (cfg.emptyText ?? '—');

  const isEmpty = value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
  const negative = !isEmpty && colorize && isNegativeDecimal(value, resolvedMaxDecimals);

  const mergedClassName = className ? `ah-money ${className}` : 'ah-money';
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

  const text = formatMoney(value, {
    minDecimals: resolvedMinDecimals,
    maxDecimals: resolvedMaxDecimals,
    trimTrailingZeros: resolvedTrim,
    thousandSeparator: resolvedThousand,
    symbol: resolvedSymbol,
    currency: resolvedCurrency
  });

  return (
    <span className={mergedClassName} style={mergedStyle}>
      {text}
    </span>
  );
};

export default AhMoney;
