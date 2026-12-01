import { Badge, Drawer, Tooltip, theme } from 'antd';
import React from 'react';
import './index.less';

export interface IAhAppShellItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number;
}

export interface IAhAppShellProps {
  items: IAhAppShellItem[];
  footerItems?: IAhAppShellItem[];
  footerExtra?: React.ReactNode;
  activeKey?: string;
  onActiveChange?: (key: string) => void;
  sidebar?: React.ReactNode;
  sidebarVisible?: boolean;
  sidebarCollapsed?: boolean;
  mobileSidebarOpen?: boolean;
  onMobileSidebarClose?: () => void;
  header?: React.ReactNode;
  contentFullBleed?: boolean;
  children?: React.ReactNode;
}

const AhAppShell = ({
  items,
  footerItems,
  footerExtra,
  activeKey,
  onActiveChange,
  sidebar,
  sidebarVisible = true,
  sidebarCollapsed = false,
  mobileSidebarOpen = false,
  onMobileSidebarClose,
  header,
  contentFullBleed = false,
  children
}: IAhAppShellProps) => {
  const { token } = theme.useToken();
  const showSidebar = sidebar !== undefined && sidebar !== null && sidebarVisible;
  const dark = token.colorBgContainer !== '#ffffff' && token.colorBgContainer !== '#fff';
  const railBg = dark ? '#0a0a0b' : '#f6f6f6';

  const renderItem = (item: IAhAppShellItem) => {
    const selected = item.key === activeKey;
    const iconNode =
      item.badge && item.badge > 0 ? (
        <Badge count={item.badge} size="small" offset={[4, -2]}>
          <span className="ah-app-shell-rail-icon" aria-hidden="true">
            {item.icon}
          </span>
        </Badge>
      ) : (
        <span className="ah-app-shell-rail-icon" aria-hidden="true">
          {item.icon}
        </span>
      );

    return (
      <Tooltip key={item.key} title={item.label} placement="right" mouseEnterDelay={0.25}>
        <button
          type="button"
          className={selected ? 'ah-app-shell-rail-btn is-active' : 'ah-app-shell-rail-btn'}
          aria-label={item.label}
          aria-current={selected ? 'page' : undefined}
          onClick={() => onActiveChange?.(item.key)}
        >
          {iconNode}
        </button>
      </Tooltip>
    );
  };

  return (
    <div
      className={[
        'ah-app-shell',
        dark ? 'is-dark' : 'is-light',
        showSidebar ? 'has-sidebar' : 'no-sidebar',
        sidebarCollapsed ? 'is-sidebar-collapsed' : ''
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ background: railBg, color: token.colorText }}
    >
      <aside className="ah-app-shell-rail" aria-label="全局导航" style={{ background: railBg }}>
        <nav className="ah-app-shell-rail-nav">{items.map(renderItem)}</nav>
        {(footerItems?.length || footerExtra) && (
          <div className="ah-app-shell-rail-footer">
            <div
              className="ah-app-shell-rail-divider"
              role="separator"
              style={{ background: token.colorBorderSecondary }}
            />
            {footerItems?.map(renderItem)}
            {footerExtra}
          </div>
        )}
      </aside>

      {showSidebar && (
        <aside
          className={
            sidebarCollapsed ? 'ah-app-shell-sidebar is-collapsed' : 'ah-app-shell-sidebar'
          }
          style={{
            background: token.colorBgContainer,
            borderColor: token.colorBorderSecondary
          }}
        >
          <div className="ah-app-shell-sidebar-inner">{sidebar}</div>
        </aside>
      )}

      {showSidebar && (
        <Drawer
          className="ah-app-shell-mobile-drawer"
          placement="left"
          open={mobileSidebarOpen}
          onClose={onMobileSidebarClose}
          width={280}
          closable={false}
          styles={{ body: { padding: 0 } }}
        >
          {sidebar}
        </Drawer>
      )}

      <div
        className="ah-app-shell-main"
        style={{ background: token.colorBgContainer }}
      >
        {header !== undefined && header !== null && (
          <header
            className="ah-app-shell-header"
            style={{
              background: token.colorBgContainer,
              borderColor: token.colorBorderSecondary
            }}
          >
            {header}
          </header>
        )}
        <div
          className={
            contentFullBleed ? 'ah-app-shell-content is-full-bleed' : 'ah-app-shell-content'
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default AhAppShell;
