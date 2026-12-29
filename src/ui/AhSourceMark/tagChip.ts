import type { ThemeConfig } from 'antd';
import type { CSSProperties } from 'react';
import type { AhSourceMarkSize } from './types';

const TAG_CHIP_SIZE: Record<
  AhSourceMarkSize,
  { fontSize: number; lineHeight: number; paddingInline: number; paddingBlock: number }
> = {
  middle: {
    fontSize: 14,
    lineHeight: 22,
    paddingInline: 12,
    paddingBlock: 4
  },
  large: {
    fontSize: 15,
    lineHeight: 24,
    paddingInline: 16,
    paddingBlock: 6
  }
};

export function tagTheme(size: AhSourceMarkSize): ThemeConfig {
  const token = TAG_CHIP_SIZE[size];
  return {
    components: {
      Tag: {
        fontSize: token.fontSize,
        lineHeight: token.lineHeight,
        borderRadius: 999
      }
    }
  };
}

/** CheckableTag 需单独挂 style，主题 token 的圆角对可选标签不生效 */
export function tagChipStyle(size: AhSourceMarkSize): CSSProperties {
  const token = TAG_CHIP_SIZE[size];
  return {
    borderRadius: 999,
    fontSize: token.fontSize,
    lineHeight: `${token.lineHeight}px`,
    padding: `${token.paddingBlock}px ${token.paddingInline}px`,
    marginInlineEnd: 0
  };
}
