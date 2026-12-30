import {
  CheckOutlined,
  CloseOutlined,
  CopyOutlined,
  LeftOutlined,
  ReloadOutlined,
  RightOutlined,
  SearchOutlined
} from '@ant-design/icons';
import { Button, Input, Select, Skeleton, Tooltip } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import AhModal from '../AhModal';
import { AhReleaseContent } from './AhReleaseContent';
import {
  compareSemver,
  copyTextSafe,
  formatDisplayVersion,
  formatReleaseDateFull,
  formatReleaseDateShort,
  formatShortGitHash,
  getReleaseTimeMs,
  getUpdateTypeMeta,
  resolveReleaseCommit
} from './releaseUtils';
import type { IAhVersionChangelogModalProps, IReleaseItem } from './types';
import './index.less';

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(max-width: 767px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent): void => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return (): void => mq.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

/**
 * 通用双栏版本更新演进弹窗（基于 AhModal）：
 * - 左栏：搜索、多应用/模块筛选 chips、时间轴列表
 * - 右栏：品牌淡渐变头部（版本、所属应用、状态、类型、发布时间/人、commit 复制、上下版、关闭）+ 独立滚动正文
 * - 移动端（< 768px）自动切换为顶部下拉选择
 */
export const AhVersionChangelogModal: React.FC<IAhVersionChangelogModalProps> = ({
  open,
  onClose,
  items,
  apps = [],
  loading = false,
  error = null,
  onReload,
  initialSelectedKey,
  initialAppFilter = 'all',
  buildCommit = null,
  showGitHash = false,
  height,
  showTechDescription = false,
  onLoadDetail,
  onNavigate,
  onAsk,
  onSelectItem,
  onOpenMarkSeen,
  headerBanner,
  title = '版本演进',
  searchPlaceholder = '搜索应用、版本或更新内容',
  emptyDescription = '暂无版本记录',
  mdPlus,
  'data-testid': dataTestId
}) => {
  const isMobile = useIsMobileViewport();
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [appFilter, setAppFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [commitCopied, setCommitCopied] = useState(false);

  useEffect(() => {
    setCommitCopied(false);
  }, [selectedKey, open]);

  const detailCacheRef = useRef<Map<string, Partial<IReleaseItem>>>(new Map());
  const [detailTick, setDetailTick] = useState(0);
  const [detailLoadingKey, setDetailLoadingKey] = useState<string>('');
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setAppFilter(initialAppFilter || 'all');
    setQuery('');
    setDetailError(null);
    if (items.length > 0) {
      const target =
        (initialSelectedKey &&
          items.find((i) => i.uniqueKey === initialSelectedKey || i.id === initialSelectedKey)) ||
        items.find((i) => i.isCurrent) ||
        items[0];
      setSelectedKey(target.uniqueKey);
      onOpenMarkSeen?.(target);
    } else if (!loading && error && onReload) {
      onReload();
    }
  }, [open, initialSelectedKey, initialAppFilter]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (appFilter !== 'all' && item.appAlias !== appFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.version.toLowerCase().includes(q) ||
        formatDisplayVersion(item.version).toLowerCase().includes(q) ||
        (showGitHash && (item.gitHash || '').toLowerCase().includes(q)) ||
        (item.appName || '').toLowerCase().includes(q) ||
        (item.appShortName || '').toLowerCase().includes(q) ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [appFilter, items, query, showGitHash]);

  useEffect(() => {
    if (!open || filteredItems.length === 0) return;
    const exists = filteredItems.some((i) => i.uniqueKey === selectedKey);
    if (!exists) {
      const preferred =
        (initialSelectedKey &&
          filteredItems.find(
            (i) => i.uniqueKey === initialSelectedKey || i.id === initialSelectedKey
          )) ||
        filteredItems.find((i) => i.isCurrent) ||
        filteredItems[0];
      setSelectedKey(preferred.uniqueKey);
    }
  }, [filteredItems, initialSelectedKey, open, selectedKey]);

  const selectedIndex = useMemo(() => {
    const idx = filteredItems.findIndex((i) => i.uniqueKey === selectedKey);
    return idx >= 0 ? idx : 0;
  }, [filteredItems, selectedKey]);

  const rawSelectedItem = filteredItems[selectedIndex] || null;
  const cachedPatch = rawSelectedItem ? detailCacheRef.current.get(rawSelectedItem.uniqueKey) : undefined;
  void detailTick;

  const selectedItem = useMemo<IReleaseItem | null>(() => {
    if (!rawSelectedItem) return null;
    if (!cachedPatch) return rawSelectedItem;
    return { ...rawSelectedItem, ...cachedPatch };
  }, [cachedPatch, rawSelectedItem]);

  useEffect(() => {
    if (!open || !rawSelectedItem || !onLoadDetail) return undefined;
    const key = rawSelectedItem.uniqueKey;
    if ((rawSelectedItem.description && rawSelectedItem.description.trim()) || detailCacheRef.current.has(key)) {
      setDetailError(null);
      setDetailLoadingKey('');
      return undefined;
    }
    let active = true;
    setDetailLoadingKey(key);
    setDetailError(null);
    onLoadDetail(rawSelectedItem)
      .then((res) => {
        if (!active || !res) return;
        const patch: Partial<IReleaseItem> =
          typeof res === 'string' ? { description: res } : res;
        detailCacheRef.current.set(key, patch);
        setDetailTick((t) => t + 1);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDetailError(err instanceof Error ? err.message : '无法加载版本详情');
      })
      .finally(() => {
        if (active) {
          setDetailLoadingKey('');
        }
      });
    return (): void => {
      active = false;
    };
  }, [open, rawSelectedItem, onLoadDetail]);

  const newerItem = selectedIndex > 0 ? filteredItems[selectedIndex - 1] : null;
  const olderItem =
    selectedIndex < filteredItems.length - 1 ? filteredItems[selectedIndex + 1] : null;

  const handleSelectItem = (item: IReleaseItem): void => {
    setSelectedKey(item.uniqueKey);
    onSelectItem?.(item);
  };

  const handleNavigate = (href: string): void => {
    if (!href.startsWith('/')) return;
    onClose();
    onNavigate?.(href);
  };

  const { isMultiApp, latestItemByApp, latestKeyByApp } = useMemo(() => {
    const appSet = new Set<string>();
    apps.forEach((a) => {
      const k = a.appAlias || a.infoId;
      if (k) appSet.add(k);
    });
    items.forEach((i) => {
      const k = i.appAlias || i.infoId;
      if (k) appSet.add(k);
    });
    const byApp = new Map<string, IReleaseItem>();
    items.forEach((item) => {
      const key = item.appAlias || item.infoId || '';
      if (!key) return;
      const prev = byApp.get(key);
      if (!prev) {
        byApp.set(key, item);
        return;
      }
      const tsCurr = getReleaseTimeMs(item);
      const tsPrev = getReleaseTimeMs(prev);
      if (tsCurr > tsPrev || (tsCurr === tsPrev && compareSemver(item.version, prev.version) > 0)) {
        byApp.set(key, item);
      }
    });
    const keyMap = new Map<string, string>();
    byApp.forEach((val, key) => {
      keyMap.set(key, val.uniqueKey);
    });
    return {
      isMultiApp: appSet.size > 1,
      latestItemByApp: byApp,
      latestKeyByApp: keyMap
    };
  }, [apps, items]);

  const isItemCurrent = (item?: IReleaseItem | null): boolean => {
    if (!item) return false;
    if (isMultiApp) {
      return latestKeyByApp.get(item.appAlias || item.infoId || '') === item.uniqueKey;
    }
    return Boolean(item.isCurrent);
  };

  const selectedIsCurrent = isItemCurrent(selectedItem);
  const activeCommit = showGitHash
    ? resolveReleaseCommit(
        selectedItem ? { gitHash: selectedItem.gitHash, isCurrent: selectedIsCurrent } : null,
        buildCommit
      )
    : null;

  const handleCopyCommit = async (): Promise<void> => {
    if (!activeCommit) return;
    const ok = await copyTextSafe(activeCommit.full || activeCommit.short);
    if (!ok) return;
    setCommitCopied(true);
    window.setTimeout(() => setCommitCopied(false), 1800);
  };

  const shellStyle =
    height !== undefined
      ? { height: typeof height === 'number' ? `${height}px` : height }
      : undefined;

  const typeMeta = selectedItem ? getUpdateTypeMeta(selectedItem.updateType) : null;
  const isDetailLoading = Boolean(selectedItem && detailLoadingKey === selectedItem.uniqueKey);

  return (
    <AhModal
      open={open}
      onCancel={onClose}
      footer={null}
      width={1000}
      closable={false}
      destroyOnHidden
      data-testid={dataTestId}
      className="ah-changelog-modal"
      styles={{
        container: { padding: 0, borderRadius: 14, overflow: 'hidden' },
        body: { padding: 0 }
      }}
      scrollYStyles={{ padding: 0, borderRadius: 14 }}
    >
      <div className="ah-changelog-shell" style={shellStyle}>
        {!isMobile && (
          <aside className="ah-changelog-rail">
            <div className="ah-changelog-rail-head">
              <span className="ah-changelog-rail-title">{title}</span>
              <span className="ah-changelog-count ah-version-numeral">{filteredItems.length}</span>
            </div>

            <div className="ah-changelog-search">
              <Input
                size="small"
                allowClear
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                prefix={<SearchOutlined className="ah-changelog-search-icon" />}
                placeholder={searchPlaceholder}
              />
            </div>

            {apps.length > 1 && (
              <div className="ah-changelog-filters">
                <button
                  type="button"
                  onClick={() => setAppFilter('all')}
                  className={`ah-changelog-chip ${appFilter === 'all' ? 'is-active' : ''}`}
                >
                  全部
                </button>
                {apps.map((app) => {
                  const appKey = app.appAlias || app.infoId;
                  const latestVer = latestItemByApp.get(appKey)?.version || app.version;
                  return (
                    <button
                      key={appKey}
                      type="button"
                      onClick={() => setAppFilter(app.appAlias)}
                      className={`ah-changelog-chip ${appFilter === app.appAlias ? 'is-active' : ''}`}
                    >
                      <span>{app.shortName}</span>
                      {latestVer && (
                        <span className="ah-changelog-chip-ver ah-version-numeral">
                          {formatDisplayVersion(latestVer)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="ah-changelog-list">
              {loading && items.length === 0 ? (
                <div className="ah-changelog-skeleton-pad">
                  <Skeleton active title={false} paragraph={{ rows: 4 }} />
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="ah-changelog-list-empty">未找到匹配版本</div>
              ) : (
                filteredItems.map((item) => {
                  const active = selectedItem?.uniqueKey === item.uniqueKey;
                  const tm = getUpdateTypeMeta(item.updateType);
                  const itemIsCurrent = isItemCurrent(item);
                  return (
                    <button
                      key={item.uniqueKey}
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={`ah-changelog-item ${active ? 'is-active' : ''}`}
                    >
                      <span className="ah-changelog-dot" aria-hidden="true" />
                      <div className="ah-changelog-item-body">
                        {isMultiApp ? (
                          <>
                            <div className="ah-changelog-item-top">
                              <span className="ah-changelog-item-title-group">
                                <span className="ah-changelog-item-app">
                                  {item.appShortName || item.appName || '系统'}
                                </span>
                                <span className="ah-changelog-item-ver-pill ah-version-numeral">
                                  {formatDisplayVersion(item.version)}
                                </span>
                              </span>
                              {itemIsCurrent ? (
                                <span className="ah-changelog-badge-current">当前</span>
                              ) : tm ? (
                                <span className={`ah-changelog-type ah-changelog-type--${tm.tone}`}>
                                  {tm.label}
                                </span>
                              ) : null}
                            </div>
                            <div className="ah-changelog-item-meta">
                              <span className="ah-changelog-item-meta-left">
                                {itemIsCurrent && tm && (
                                  <span className="ah-changelog-item-type-text">{tm.label}</span>
                                )}
                                {showGitHash && item.gitHash && (
                                  <span className="ah-changelog-item-hash ah-version-mono">
                                    {formatShortGitHash(item.gitHash)}
                                  </span>
                                )}
                              </span>
                              <span className="ah-version-numeral">
                                {formatReleaseDateShort(item.releaseTime || item.creTime)}
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="ah-changelog-item-top">
                              <span className="ah-changelog-item-ver ah-version-numeral">
                                {formatDisplayVersion(item.version)}
                              </span>
                              {itemIsCurrent ? (
                                <span className="ah-changelog-badge-current">最新</span>
                              ) : tm ? (
                                <span className={`ah-changelog-type ah-changelog-type--${tm.tone}`}>
                                  {tm.label}
                                </span>
                              ) : null}
                            </div>
                            <div className="ah-changelog-item-meta">
                              <span className="ah-changelog-item-meta-left">
                                {item.appShortName && (
                                  <span className="ah-changelog-app-tag">{item.appShortName}</span>
                                )}
                                {showGitHash && item.gitHash && (
                                  <span className="ah-changelog-item-hash ah-version-mono">
                                    {formatShortGitHash(item.gitHash)}
                                  </span>
                                )}
                              </span>
                              <span className="ah-version-numeral">
                                {formatReleaseDateShort(item.releaseTime || item.creTime)}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        )}

        <section className="ah-changelog-main">
          {isMobile && (
            <div className="ah-changelog-mobile-bar">
              <span className="ah-changelog-mobile-label">版本</span>
              <Select
                className="ah-changelog-mobile-select"
                size="small"
                showSearch
                optionFilterProp="label"
                value={selectedItem?.uniqueKey}
                onChange={(val) => {
                  const found = filteredItems.find((i) => i.uniqueKey === val);
                  if (found) handleSelectItem(found);
                }}
                options={filteredItems.map((item) => ({
                  value: item.uniqueKey,
                  label: `${item.appShortName ? `${item.appShortName} ` : ''}${formatDisplayVersion(item.version)}${isItemCurrent(item) ? (isMultiApp ? '（当前）' : '（最新）') : ''} · ${formatReleaseDateShort(item.releaseTime || item.creTime)}`
                }))}
              />
              <Button
                type="text"
                size="small"
                icon={<CloseOutlined />}
                onClick={onClose}
                aria-label="关闭版本记录"
              />
            </div>
          )}

          {headerBanner && <div className="ah-changelog-banner">{headerBanner}</div>}

          <header className="ah-changelog-header">
            <div className="ah-changelog-header-info">
              <div className="ah-changelog-title-row">
                <h2 className="ah-changelog-heading ah-version-numeral">
                  {selectedItem ? (
                    isMultiApp && selectedItem.appShortName ? (
                      <>
                        <span className="ah-changelog-heading-app">
                          {selectedItem.appShortName}
                        </span>
                        <span className="ah-changelog-heading-sep" aria-hidden="true">
                          ·
                        </span>
                        <span>{formatDisplayVersion(selectedItem.version)}</span>
                      </>
                    ) : (
                      formatDisplayVersion(selectedItem.version)
                    )
                  ) : (
                    '版本更新记录'
                  )}
                </h2>
                {!isMultiApp && selectedItem?.appShortName && (
                  <span className="ah-changelog-badge-app">{selectedItem.appShortName}</span>
                )}
                {selectedItem && (
                  <span
                    className={
                      selectedIsCurrent
                        ? 'ah-changelog-badge-current'
                        : 'ah-changelog-badge-history'
                    }
                  >
                    {selectedIsCurrent ? (isMultiApp ? '当前版本' : '最新发布') : '历史版本'}
                  </span>
                )}
                {typeMeta && (
                  <span className={`ah-changelog-type ah-changelog-type--${typeMeta.tone}`}>
                    {typeMeta.label}
                  </span>
                )}
                {selectedItem?.versionScope === 1 && (
                  <span className="ah-changelog-badge-internal">内部版本</span>
                )}
              </div>

              {selectedItem?.title && (
                <div className="ah-changelog-subtitle">{selectedItem.title}</div>
              )}

              {selectedItem && (
                <div className="ah-changelog-meta-row">
                  <span className="ah-version-numeral">
                    发布于 {formatReleaseDateFull(selectedItem.releaseTime || selectedItem.creTime)}
                  </span>
                  {selectedItem.appName && <span>所属应用：{selectedItem.appName}</span>}
                  {selectedItem.creUserName && <span>发布人：{selectedItem.creUserName}</span>}
                  {activeCommit && (
                    <Tooltip title={`点击复制完整提交号：${activeCommit.full}`}>
                      <button
                        type="button"
                        onClick={() => void handleCopyCommit()}
                        className="ah-changelog-commit-pill"
                      >
                        <span>{activeCommit.short}</span>
                        {commitCopied ? (
                          <CheckOutlined style={{ fontSize: 10 }} />
                        ) : (
                          <CopyOutlined style={{ fontSize: 10, opacity: 0.7 }} />
                        )}
                      </button>
                    </Tooltip>
                  )}
                </div>
              )}
            </div>

            <div className="ah-changelog-header-actions">
              {onReload && (
                <Tooltip title="刷新版本记录">
                  <Button
                    size="small"
                    icon={<ReloadOutlined spin={loading} />}
                    onClick={onReload}
                    aria-label="刷新版本记录"
                  />
                </Tooltip>
              )}
              <Tooltip
                title={
                  olderItem
                    ? `查看 ${olderItem.appShortName ? `${olderItem.appShortName} ` : ''}${formatDisplayVersion(olderItem.version)}`
                    : '已是更早版本'
                }
              >
                <Button
                  size="small"
                  icon={<LeftOutlined />}
                  disabled={!olderItem}
                  onClick={() => olderItem && handleSelectItem(olderItem)}
                >
                  上一版
                </Button>
              </Tooltip>
              <Tooltip
                title={
                  newerItem
                    ? `查看 ${newerItem.appShortName ? `${newerItem.appShortName} ` : ''}${formatDisplayVersion(newerItem.version)}`
                    : '已是最新版本'
                }
              >
                <Button
                  size="small"
                  disabled={!newerItem}
                  onClick={() => newerItem && handleSelectItem(newerItem)}
                >
                  下一版
                  <RightOutlined />
                </Button>
              </Tooltip>
              {!isMobile && (
                <Button
                  type="text"
                  size="small"
                  icon={<CloseOutlined />}
                  onClick={onClose}
                  aria-label="关闭版本记录"
                />
              )}
            </div>
          </header>

          <div className="ah-changelog-body">
            {(loading && !selectedItem) || isDetailLoading ? (
              <div className="ah-changelog-skeleton-pad">
                <Skeleton active paragraph={{ rows: 6 }} />
              </div>
            ) : (error && !selectedItem) || detailError ? (
              <div className="ah-changelog-error">
                <div className="ah-changelog-error-title">暂时无法读取版本记录</div>
                <div className="ah-changelog-error-desc">{detailError || error}</div>
                {onReload && (
                  <Button size="small" icon={<ReloadOutlined />} onClick={onReload}>
                    重新加载
                  </Button>
                )}
              </div>
            ) : selectedItem ? (
              <AhReleaseContent
                content={selectedItem.description}
                format={selectedItem.format}
                title={`${formatDisplayVersion(selectedItem.version)} 更新说明`}
                techDescription={selectedItem.techDescription}
                showTechDescription={showTechDescription}
                onNavigate={onNavigate ? handleNavigate : undefined}
                onAsk={onAsk}
                mdPlus={mdPlus}
                showOutline={false}
              />
            ) : (
              <div className="ah-changelog-empty">{emptyDescription}</div>
            )}
          </div>
        </section>
      </div>
    </AhModal>
  );
};

export default AhVersionChangelogModal;
