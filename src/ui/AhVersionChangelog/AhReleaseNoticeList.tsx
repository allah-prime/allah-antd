import { ReloadOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Empty, Skeleton, Tag } from 'antd';
import React from 'react';
import {
  extractVersionHeadline,
  formatDisplayVersion,
  formatReleaseDateFull,
  getUpdateTypeMeta
} from './releaseUtils';
import type { IAhReleaseNoticeListProps } from './types';
import './index.less';

const PanelSkeleton: React.FC = () => (
  <div className="ah-release-notice-skeleton">
    {['a', 'b', 'c'].map((slot) => (
      <div key={slot} className="ah-release-notice-skeleton-card">
        <Skeleton active title={{ width: '55%' }} paragraph={{ rows: 1, width: '90%' }} />
      </div>
    ))}
  </div>
);

/**
 * 顶栏通知面板共用的「最近更新 / 模块版本」列表块。
 */
export const AhReleaseNoticeList: React.FC<IAhReleaseNoticeListProps> = ({
  releases,
  modules = [],
  activeTab = 'updates',
  unread = false,
  loading = false,
  error = null,
  onRetry,
  onOpenRelease,
  onOpenModule,
  onViewAll,
  viewAllLabel = '查看全部更新',
  emptyDescription = '暂无更新记录'
}) => {
  if (activeTab === 'modules') {
    return (
      <div className="ah-release-notice-wrap">
        {modules.length === 0 ? (
          <div className="ah-release-notice-empty">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无模块版本信息" />
          </div>
        ) : (
          <div className="ah-release-notice-list">
            {modules.map((mod) => (
              <button
                key={mod.appAlias || mod.infoId}
                type="button"
                className="ah-release-notice-item"
                onClick={() => onOpenModule?.(mod)}
              >
                <div className="ah-release-notice-item-top">
                  <span className="ah-release-notice-item-title">{mod.appName || mod.shortName}</span>
                  {mod.version && (
                    <span className="ah-release-notice-ver ah-version-numeral">
                      {formatDisplayVersion(mod.version)}
                    </span>
                  )}
                </div>
                <div className="ah-release-notice-item-meta">
                  <span className="ah-version-mono">{mod.appAlias}</span>
                  {mod.latestPublishedAt && (
                    <span className="ah-version-numeral">
                      {formatReleaseDateFull(mod.latestPublishedAt)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
        {onViewAll && (
          <div className="ah-release-notice-footer">
            <Button type="link" size="small" onClick={onViewAll}>
              {viewAllLabel}
              <RightOutlined />
            </Button>
          </div>
        )}
      </div>
    );
  }

  const latestKey = releases[0]?.uniqueKey || releases[0]?.id;

  return (
    <div className="ah-release-notice-wrap">
      {loading && releases.length === 0 ? (
        <PanelSkeleton />
      ) : error ? (
        <div className="ah-release-notice-error" role="alert">
          <p className="ah-release-notice-error-text">{error}</p>
          {onRetry && (
            <Button size="small" icon={<ReloadOutlined />} onClick={onRetry}>
              重试
            </Button>
          )}
        </div>
      ) : releases.length === 0 ? (
        <div className="ah-release-notice-empty">
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyDescription} />
        </div>
      ) : (
        <div className="ah-release-notice-list">
          {releases.map((row) => {
            const rowKey = row.uniqueKey || row.id;
            const fresh = unread && rowKey === latestKey;
            const meta = getUpdateTypeMeta(row.updateType);
            const fallback = extractVersionHeadline(row.description, row.version);
            const itemTitle = row.title || fallback.title;
            const itemSummary = row.summary || fallback.summary;
            return (
              <button
                key={rowKey}
                type="button"
                className={`ah-release-notice-item ${fresh ? 'is-unread' : ''}`}
                data-testid={`header-release-item-${row.id}`}
                onClick={() => onOpenRelease(row)}
              >
                <div className="ah-release-notice-item-top">
                  <span className="ah-release-notice-tags">
                    {fresh && <span className="ah-version-unread-dot" aria-hidden="true" />}
                    <span className="ah-release-notice-ver ah-version-numeral">
                      {formatDisplayVersion(row.version)}
                    </span>
                    {row.appShortName && (
                      <Tag style={{ marginInlineEnd: 0, fontSize: 11 }}>{row.appShortName}</Tag>
                    )}
                    {meta && (
                      <Tag color={meta.color} style={{ marginInlineEnd: 0, fontSize: 11 }}>
                        {meta.noticeLabel}
                      </Tag>
                    )}
                  </span>
                  <span className="ah-release-notice-time ah-version-numeral">
                    {formatReleaseDateFull(row.releaseTime || row.creTime)}
                  </span>
                </div>
                <div className="ah-release-notice-item-title">{itemTitle}</div>
                {itemSummary && (
                  <div className="ah-release-notice-item-summary">{itemSummary}</div>
                )}
              </button>
            );
          })}
        </div>
      )}
      {onViewAll && (
        <div className="ah-release-notice-footer">
          <Button type="link" size="small" onClick={onViewAll}>
            {viewAllLabel}
            <RightOutlined />
          </Button>
        </div>
      )}
    </div>
  );
};

export default AhReleaseNoticeList;
