/**
 * AhSourceMark 色板、Chip 着色与自定义标签默认色（PC / 移动端逻辑一致）。
 */
import type { CSSProperties } from 'react';
import type { AhMarkGroup } from './types';

/** 内置 8 色自定义标签色板 */
export const DEFAULT_CUSTOM_COLOR_OPTIONS = [
  '#1677ff',
  '#52c41a',
  '#722ed1',
  '#fa8c16',
  '#eb2f96',
  '#13c2c2',
  '#f5222d',
  '#8c8c8c'
];

/** `#rrggbb` → `#rrggbbaa` */
export function withAlpha(hex: string, alpha: number) {
  if (!hex.startsWith('#') || hex.length !== 7) {
    return hex;
  }
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}

/** Ant Design CheckableTag 胶囊态着色 */
export function chipColorStyle(
  base: CSSProperties,
  color: string | undefined,
  checked: boolean
): CSSProperties {
  if (!color) {
    return base;
  }
  if (checked) {
    return {
      ...base,
      borderColor: color,
      backgroundColor: withAlpha(color, 0.12),
      color
    };
  }
  return {
    ...base,
    borderColor: withAlpha(color, 0.45)
  };
}

/** 自定义标签默认色：分组 tagColor → primaryColor → 色板首项 */
export function resolveCustomDefaultColor(
  groupKey: string,
  groups: AhMarkGroup[],
  primaryColor: string | undefined,
  palette: string[]
) {
  const group = groups.find(item => item.key === groupKey);
  if (group?.tagColor) {
    return group.tagColor;
  }
  if (primaryColor) {
    return primaryColor;
  }
  return palette[0] ?? '#1677ff';
}

export const colorDotStyle: CSSProperties = {
  width: 28,
  height: 28,
  padding: 0,
  border: '2px solid transparent',
  borderRadius: '50%',
  cursor: 'pointer',
  flexShrink: 0
};

export const colorDotActiveStyle: CSSProperties = {
  borderColor: '#16233a',
  boxShadow: 'inset 0 0 0 2px #fff'
};
