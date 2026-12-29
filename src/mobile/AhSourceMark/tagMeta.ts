/**
 * AhMobileSourceMark 移动端：分组归一化、标签色解析、与 PC `colorUtils` 对齐的色板工具。
 */
import type { CSSProperties } from 'react';
import type { AhMobileMarkGroup, AhMobileMarkTag } from './types';

/** 内置自定义标签色板（与 PC `DEFAULT_CUSTOM_COLOR_OPTIONS` 一致） */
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

const DEFAULT_ACCENT = '#1677ff';

/** 将 `#rrggbb` 转为带 alpha 的 8 位 hex */
export function withAlpha(hex: string, alpha: number) {
  if (!hex.startsWith('#') || hex.length !== 7) {
    return hex;
  }
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}

/** Chip 多选态基础样式（胶囊圆角） */
export const MOBILE_CHIP_BASE: CSSProperties = {
  borderRadius: 999,
  lineHeight: '22px'
};

/** CheckableTag 风格：选中用色块描边+浅底，未选中弱化描边 */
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

export const COLOR_DOT_STYLE: CSSProperties = {
  width: 24,
  height: 24,
  padding: 0,
  border: '2px solid transparent',
  borderRadius: '50%',
  cursor: 'pointer',
  flexShrink: 0
};

export const COLOR_DOT_ACTIVE_STYLE: CSSProperties = {
  borderColor: '#1677ff',
  boxShadow: '0 0 0 2px #fff inset'
};

export type ResolvedTag = {
  key: string;
  label: string;
  color?: string;
};

export type NormalizedMarkGroup = Omit<AhMobileMarkGroup, 'tags'> & {
  items: ResolvedTag[];
};

/** 静态 `tags` 项 → 统一的 key / label / color */
export function resolveTag(item: AhMobileMarkTag, groupTagColor?: string): ResolvedTag {
  if (typeof item === 'string') {
    return {
      key: item,
      label: item,
      color: groupTagColor
    };
  }
  return {
    key: item.value ?? item.label,
    label: item.label,
    color: item.color ?? groupTagColor
  };
}

/** 展平分组并建立 value → 元数据 Map，供展示与校验 */
export function normalizeMarkGroups(groups: AhMobileMarkGroup[]) {
  const tagMetaMap = new Map<string, ResolvedTag>();
  const normalizedGroups: NormalizedMarkGroup[] = groups.map(group => {
    const items = group.tags.map(tag => {
      const resolved = resolveTag(tag, group.tagColor);
      tagMetaMap.set(resolved.key, resolved);
      return resolved;
    });
    return { ...group, items };
  });
  return { tagMetaMap, normalizedGroups };
}

/** 预设标签所属分组标题（摘要「· 分类」回显） */
export function findPresetGroupTitle(
  tagKey: string,
  normalizedGroups: NormalizedMarkGroup[]
): string | undefined {
  for (const group of normalizedGroups) {
    if (group.items.some(item => item.key === tagKey)) {
      return group.title;
    }
  }
  return undefined;
}

/** 通过 CSS 变量 `--ah-tag-color` 驱动 Less 中的选中/摘要色 */
export function tagAccentStyle(color?: string, primaryColor?: string): CSSProperties | undefined {
  const accent = color || primaryColor;
  if (!accent) {
    return undefined;
  }
  return { '--ah-tag-color': accent } as CSSProperties;
}

/**
 * 切换自定义归属分类时，默认选中色：分组 tagColor → primaryColor → 色板首项。
 */
export function resolveCustomDefaultColor(
  groupKey: string,
  groups: AhMobileMarkGroup[],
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
  return palette[0] ?? DEFAULT_ACCENT;
}

const PRESET_TAG_COLORS = new Set(['default', 'primary', 'success', 'warning', 'danger']);

/**
 * 摘要区自绘 Tag：antd-mobile 预设名走 `color` 属性，hex 走内联样式。
 */
export function summaryTagColorProp(
  color: string | undefined,
  primaryColor?: string
): { color?: string; style?: CSSProperties } {
  const accent = color || primaryColor;
  if (!accent) {
    return { color: 'primary' };
  }
  if (PRESET_TAG_COLORS.has(accent)) {
    return { color: accent };
  }
  return {
    color: 'primary',
    style: {
      '--ah-tag-color': accent,
      '--border-color': accent,
      '--text-color': accent,
      '--background-color': `${accent}14`,
      borderColor: accent,
      color: accent,
      background: `${accent}14`,
      borderRadius: 999
    } as CSSProperties
  };
}
