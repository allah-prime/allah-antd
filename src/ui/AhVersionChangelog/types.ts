import type React from 'react';
import type { IMdPlusConfig } from '../../edit/mdPlus/types';

export type ReleaseFormat = 'md-plus' | 'html-fragment' | 'full-html';

export interface IReleaseBuildCommit {
  short: string;
  full: string;
}

export interface IReleaseAppMeta {
  infoId: string;
  appAlias: string;
  appName: string;
  shortName: string;
  version?: string;
  routePrefixes?: string[];
  latestReleaseId?: string | null;
  latestPublishedAt?: string | null;
  releaseCount?: number;
}

export interface IReleaseItem {
  id: string;
  uniqueKey: string;
  version: string;
  /** 关联代码提交 Git Hash（仅运营/管理员返回与展示） */
  gitHash?: string;
  description: string;
  format?: ReleaseFormat;
  title?: string;
  summary?: string;
  techDescription?: string;
  releaseTime?: string;
  creTime?: string;
  creUserName?: string;
  updateType?: number;
  versionScope?: number;
  state?: number;
  isCurrent?: boolean;
  infoId?: string;
  appAlias?: string;
  appName?: string;
  appShortName?: string;
  tags?: string[];
  highlights?: string[];
}

export interface IReleaseUpdateTypeMeta {
  label: string;
  color: string;
  tone: 'major' | 'minor' | 'patch';
  noticeLabel: string;
}

export interface IReleaseWatermark {
  id: string;
  timeMs: number;
}

export interface IAhReleaseContentProps {
  content?: string;
  format?: ReleaseFormat;
  title?: string;
  techDescription?: string;
  showTechDescription?: boolean;
  /** 容器高度（仅在 full-html 或需要限制高度时使用，默认 'auto'） */
  height?: number | string | 'auto';
  showOutline?: boolean;
  showHtmlToolbar?: boolean;
  htmlSourceMode?: 'pre' | 'monaco';
  mdPlus?: IMdPlusConfig;
  onNavigate?: (href: string) => void;
  onAsk?: (question: string) => void;
  emptyDescription?: string;
  className?: string;
}

export interface IAhVersionBadgeProps {
  version?: string;
  prefixLabel?: string;
  /** 关联代码提交 Git Hash（仅 showGitHash=true 时展示） */
  gitHash?: string | null;
  commit?: IReleaseBuildCommit | null;
  /** 是否展示代码提交 Git Hash，默认 false（仅管理员场景开启） */
  showGitHash?: boolean;
  hasUnread?: boolean;
  loading?: boolean;
  tooltip?: React.ReactNode;
  variant?: 'pill' | 'floating';
  /** 额外操作区（如 floating 模式下挂「清缓存刷新」按钮） */
  extra?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  'data-testid'?: string;
}

export interface IAhVersionChangelogModalProps {
  open: boolean;
  onClose: () => void;
  items: IReleaseItem[];
  apps?: IReleaseAppMeta[];
  loading?: boolean;
  error?: string | null;
  onReload?: () => void;
  initialSelectedKey?: string;
  initialAppFilter?: string;
  buildCommit?: IReleaseBuildCommit | null;
  /** 是否展示与检索代码提交 Git Hash，默认 false（仅管理员场景开启） */
  showGitHash?: boolean;
  /** 弹窗固定高度（默认 CSS min(740px, calc(100vh - 88px))） */
  height?: number | string;
  showTechDescription?: boolean;
  /** 按需拉取单条详情（用于列表接口不含正文的场景，如 zhjg-iot） */
  onLoadDetail?: (item: IReleaseItem) => Promise<Partial<IReleaseItem> | string | null>;
  onNavigate?: (href: string) => void;
  onAsk?: (question: string) => void;
  onSelectItem?: (item: IReleaseItem) => void;
  onOpenMarkSeen?: (item: IReleaseItem) => void;
  /** 头部横幅（例如登录自动弹出重大更新时的提示条） */
  headerBanner?: React.ReactNode;
  title?: string;
  searchPlaceholder?: string;
  emptyDescription?: string;
  mdPlus?: IMdPlusConfig;
  'data-testid'?: string;
}

export interface IAhReleaseNoticeListProps {
  releases: IReleaseItem[];
  modules?: IReleaseAppMeta[];
  activeTab?: 'updates' | 'modules';
  unread?: boolean;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onOpenRelease: (item: IReleaseItem) => void;
  onOpenModule?: (mod: IReleaseAppMeta) => void;
  onViewAll?: () => void;
  viewAllLabel?: string;
  emptyDescription?: string;
}
