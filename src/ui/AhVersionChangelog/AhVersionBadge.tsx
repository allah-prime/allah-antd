import { Tooltip } from 'antd';
import React from 'react';
import { formatDisplayVersion } from './releaseUtils';
import type { IAhVersionBadgeProps } from './types';
import './index.less';

/**
 * 统一版本号徽章触发入口：
 * - variant="pill"：侧栏标题右侧 / 顶栏右侧胶囊
 * - variant="floating"：页面右下角悬浮条（支持 extra 插槽挂「清缓存刷新」等操作）
 */
export const AhVersionBadge: React.FC<IAhVersionBadgeProps> = ({
  version,
  prefixLabel,
  commit,
  hasUnread = false,
  loading = false,
  tooltip,
  variant = 'pill',
  extra,
  onClick,
  className,
  'data-testid': dataTestId
}) => {
  const formattedVersion = formatDisplayVersion(version);
  const displayVersion = formattedVersion || (loading ? 'v...' : '版本');
  const floatingLabel = commit?.short
    ? `${displayVersion} · ${commit.short}`
    : displayVersion;

  const defaultTooltip = commit?.full
    ? `查看版本更新记录（构建 ${commit.full}）`
    : '查看最近更新';
  const resolvedTooltip = tooltip ?? defaultTooltip;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    e.stopPropagation();
    onClick?.();
  };

  if (variant === 'floating') {
    return (
      <div
        className={`ah-version-floating ${className || ''}`.trim()}
        role="contentinfo"
        aria-label="版本信息"
      >
        <Tooltip title={resolvedTooltip}>
          <button
            type="button"
            className="ah-version-floating-trigger"
            onClick={handleClick}
            data-testid={dataTestId}
          >
            {prefixLabel && <span className="ah-version-prefix">{prefixLabel}</span>}
            <span className="ah-version-numeral ah-version-mono">{floatingLabel}</span>
            {hasUnread && <span className="ah-version-unread-dot" aria-hidden="true" />}
          </button>
        </Tooltip>
        {extra && (
          <>
            <span className="ah-version-floating-sep" aria-hidden="true" />
            {extra}
          </>
        )}
      </div>
    );
  }

  return (
    <Tooltip title={resolvedTooltip} placement="bottom">
      <button
        type="button"
        className={`ah-version-pill ${className || ''}`.trim()}
        onClick={handleClick}
        aria-label={typeof resolvedTooltip === 'string' ? resolvedTooltip : '查看最近更新'}
        data-testid={dataTestId}
      >
        {prefixLabel && <span className="ah-version-prefix">{prefixLabel}</span>}
        <span className="ah-version-numeral">{displayVersion}</span>
        {hasUnread && <span className="ah-version-unread-dot" aria-hidden="true" />}
      </button>
    </Tooltip>
  );
};

export default AhVersionBadge;
