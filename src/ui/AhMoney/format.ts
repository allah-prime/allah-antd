export interface IFormatDecimalOptions {
  /** 最少保留小数位，默认 0 */
  minDecimals?: number;
  /** 最多保留小数位，超出时按四舍五入（远离 0）裁剪；未传则保留全部非零精度 */
  maxDecimals?: number;
  /** 是否去掉小数末尾多余的 0（受 minDecimals 下限保护），默认 true */
  trimTrailingZeros?: boolean;
  /** 是否启用千分位逗号，默认 true */
  thousandSeparator?: boolean;
  /** 空值时返回的文本，默认 '—' */
  emptyText?: string;
}

export interface IFormatMoneyOptions extends IFormatDecimalOptions {
  /** 货币符号（如 '¥'），默认 false（不显示） */
  symbol?: string | false;
  /** 货币代码（如 'CNY'），拼接在数字后 */
  currency?: string;
}

export interface IFormatNumberOptions extends IFormatDecimalOptions {
  /** 前缀文本 */
  prefix?: string;
  /** 后缀文本（如 '%'、' 件'） */
  suffix?: string;
}

interface ParsedDecimal {
  negative: boolean;
  intPart: string;
  fracPart: string;
}

function expandScientificNotation(raw: string): string | null {
  const match = /^([+-]?)(\d+)(?:\.(\d*))?[eE]([+-]?\d+)$/.exec(raw);
  if (!match) return null;
  const sign = match[1] === '-' ? '-' : '';
  const intDigits = match[2];
  const fracDigits = match[3] ?? '';
  const exp = parseInt(match[4], 10);
  if (!Number.isFinite(exp)) return null;

  const digits = `${intDigits}${fracDigits}`;
  const dotIndex = intDigits.length + exp;

  if (dotIndex <= 0) {
    return `${sign}0.${'0'.repeat(-dotIndex)}${digits}`;
  }
  if (dotIndex >= digits.length) {
    return `${sign}${digits}${'0'.repeat(dotIndex - digits.length)}`;
  }
  return `${sign}${digits.slice(0, dotIndex)}.${digits.slice(dotIndex)}`;
}

function parseDecimalString(value: string | number | null | undefined): ParsedDecimal | string | null {
  if (value === null || value === undefined) return null;
  let text: string;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    if (Object.is(value, -0) || value === 0) {
      return { negative: false, intPart: '0', fracPart: '' };
    }
    text = String(value);
  } else {
    text = value.trim();
    if (!text) return null;
  }

  const cleaned = text.replace(/,/g, '');
  const normalized = /[eE]/.test(cleaned) ? expandScientificNotation(cleaned) ?? cleaned : cleaned;

  const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(normalized);
  if (!match || (match[2] === '' && !match[3])) {
    return text;
  }

  const intRaw = (match[2] || '0').replace(/^0+(?=\d)/, '');
  const fracRaw = match[3] ?? '';
  const isZero = /^0+$/.test(intRaw) && (fracRaw === '' || /^0+$/.test(fracRaw));
  return {
    negative: !isZero && match[1] === '-',
    intPart: intRaw || '0',
    fracPart: fracRaw
  };
}

function roundDecimal(parsed: ParsedDecimal, maxDecimals: number): ParsedDecimal {
  const decimals = Math.max(0, Math.floor(maxDecimals));
  if (parsed.fracPart.length <= decimals) {
    return parsed;
  }
  const keepFrac = parsed.fracPart.slice(0, decimals);
  const nextDigit = parsed.fracPart.charCodeAt(decimals);
  let combined = `${parsed.intPart}${keepFrac}`;
  if (nextDigit >= 53) {
    combined = (BigInt(combined || '0') + 1n).toString();
  }
  const padded = combined.padStart(decimals + 1, '0');
  const nextInt = decimals === 0 ? padded : padded.slice(0, -decimals);
  const nextFrac = decimals === 0 ? '' : padded.slice(-decimals);
  const isZero = /^0+$/.test(nextInt) && (nextFrac === '' || /^0+$/.test(nextFrac));
  return {
    negative: !isZero && parsed.negative,
    intPart: nextInt.replace(/^0+(?=\d)/, '') || '0',
    fracPart: nextFrac
  };
}

function addThousandSeparators(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function isNegativeDecimal(
  value: string | number | null | undefined,
  maxDecimals?: number
): boolean {
  const parsed = parseDecimalString(value);
  if (!parsed || typeof parsed === 'string') return false;
  const resolved = maxDecimals !== undefined ? roundDecimal(parsed, maxDecimals) : parsed;
  return resolved.negative;
}

export function formatDecimal(
  value: string | number | null | undefined,
  options: IFormatDecimalOptions = {}
): string {
  const {
    minDecimals = 0,
    maxDecimals,
    trimTrailingZeros = true,
    thousandSeparator = true,
    emptyText = '—'
  } = options;

  const parsed = parseDecimalString(value);
  if (parsed === null) return emptyText;
  if (typeof parsed === 'string') return parsed;

  const minDec = Math.max(0, Math.floor(minDecimals));
  const boundedMax = maxDecimals !== undefined ? Math.max(minDec, Math.floor(maxDecimals)) : undefined;
  const rounded = boundedMax !== undefined ? roundDecimal(parsed, boundedMax) : parsed;

  let frac = rounded.fracPart;
  if (trimTrailingZeros) {
    frac = frac.replace(/0+$/, '');
  }
  if (frac.length < minDec) {
    frac = frac.padEnd(minDec, '0');
  }

  const intText = thousandSeparator ? addThousandSeparators(rounded.intPart) : rounded.intPart;
  const body = frac.length > 0 ? `${intText}.${frac}` : intText;
  const isZero = /^0+$/.test(rounded.intPart) && (frac === '' || /^0+$/.test(frac));
  const sign = rounded.negative && !isZero ? '-' : '';
  return `${sign}${body}`;
}

export function formatMoney(
  value: string | number | null | undefined,
  options: IFormatMoneyOptions = {}
): string {
  const {
    minDecimals = 2,
    maxDecimals,
    trimTrailingZeros = true,
    thousandSeparator = true,
    emptyText = '—',
    symbol = false,
    currency
  } = options;

  const parsed = parseDecimalString(value);
  if (parsed === null) return emptyText;
  if (typeof parsed === 'string') return parsed;

  const formatted = formatDecimal(value, {
    minDecimals,
    maxDecimals,
    trimTrailingZeros,
    thousandSeparator,
    emptyText
  });

  const negative = formatted.startsWith('-');
  const unsigned = negative ? formatted.slice(1) : formatted;
  const sym = symbol ? symbol : '';
  const sign = negative ? '-' : '';
  const ccy = currency ? ` ${currency}` : '';
  return `${sign}${sym}${unsigned}${ccy}`;
}

export function formatNumber(
  value: string | number | null | undefined,
  options: IFormatNumberOptions = {}
): string {
  const {
    minDecimals = 0,
    maxDecimals,
    trimTrailingZeros = true,
    thousandSeparator = true,
    emptyText = '—',
    prefix = '',
    suffix = ''
  } = options;

  const parsed = parseDecimalString(value);
  if (parsed === null) return emptyText;
  if (typeof parsed === 'string') return `${prefix}${parsed}${suffix}`;

  const formatted = formatDecimal(value, {
    minDecimals,
    maxDecimals,
    trimTrailingZeros,
    thousandSeparator,
    emptyText
  });
  return `${prefix}${formatted}${suffix}`;
}
