import { createFromIconfontCN } from '@ant-design/icons';
import type { IconFontProps } from '@ant-design/icons/lib/components/IconFont';
import React from 'react';
import AhAntdConfig from '../utils/AhAntdConfig';

const DEFAULT_ICON_PATH = '/icon/ah_icon.js';

type IconFontComponent = ReturnType<typeof createFromIconfontCN>;

const iconFontCache = new Map<string, IconFontComponent>();

const normalizeScriptUrl = (iconPath?: string | string[]): string | string[] => {
  if (Array.isArray(iconPath)) {
    const validPaths = iconPath.filter(item => typeof item === 'string' && item.trim().length > 0);
    if (validPaths.length === 0) {
      return DEFAULT_ICON_PATH;
    }
    return validPaths.length === 1 ? validPaths[0] : validPaths;
  }
  if (typeof iconPath === 'string' && iconPath.trim().length > 0) {
    return iconPath;
  }
  return DEFAULT_ICON_PATH;
};

const getIconFontComponent = (): IconFontComponent => {
  const scriptUrl = normalizeScriptUrl(AhAntdConfig.getOtherConfig().iconPath);
  const cacheKey = JSON.stringify(scriptUrl);
  const cached = iconFontCache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const IconCreateFont = createFromIconfontCN({ scriptUrl });
  iconFontCache.set(cacheKey, IconCreateFont);
  return IconCreateFont;
};

/**
 * 自定义icon组件，需要配置和iconFont进行使用
 * <br />
 * 如果不指定iconPath的话，就用/icon/ah_icon.js这个地址的js文件
 */
const IconFont: React.FC<IconFontProps> = props => {
  const { style = {}, ...other } = props;
  const IconCreateFont = getIconFontComponent();
  return React.createElement(IconCreateFont, { style: { fontSize: 14, ...style }, ...other });
};

export default IconFont;
