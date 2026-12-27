import { CloseOutlined } from '@ant-design/icons';
import { domUtils } from '@allahjs/utils';
import type { ModalProps } from 'antd';
import { Modal, Spin, theme } from 'antd';
import React, { useMemo } from 'react';
import './index.less';

export type IAhModalProps = {
  /** 宽度 @default '75%' */
  width?: number | string;
  /** 高度 - 默认根据内容自适应 */
  height?: number | string;
  /** 加载中 @default false */
  loading?: boolean;
  /** 内容区域样式，内部会映射到 antd Modal 的 styles.body */
  bodyStyle?: React.CSSProperties;
  /** 右侧的底部按钮 */
  rightFooter?: React.ReactNode;
  /** 是否开启垂直滚动 @default false */
  scrollY?: boolean;
  /** 区域滚动的高度 - 不设置则使用 height */
  scrollYHeight?: number | string;
  /** 滚动区域样式 */
  scrollYStyles?: React.CSSProperties;
  /** 滚动区域内边距 @default 12 */
  scrollYPadding?: number | string;
  /** 紧跟标题右侧的区域（如模式切换、状态标签） */
  titleAfter?: React.ReactNode;
  /** 标题右侧区域 */
  titleExtra?: React.ReactNode;
  /** 透传到弹窗可见容器（同时包裹标题栏、正文与底部） */
  'data-testid'?: string;
} & ModalProps;

// ─── 工具函数 ───

/** 将视口单位 (vh/vw) 或数值转为像素并减去偏移 */
const resolveSizeToPixels = (value: number | string): number => {
  if (typeof value === 'number') return value;

  const trimmed = value.trim();
  if (!trimmed) return 0;

  if (trimmed.endsWith('vh') || trimmed.endsWith('vw')) {
    return domUtils.viewportToPixels(trimmed);
  }

  if (trimmed.endsWith('px')) {
    const parsed = Number.parseFloat(trimmed);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  const parsed = Number.parseFloat(trimmed);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const resolveHeightStyle = (
  value: number | string | undefined,
  offset: number
): React.CSSProperties['height'] => {
  if (value === undefined || value === null) return undefined;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    if (trimmed.endsWith('vh') || trimmed.endsWith('vw')) {
      return `calc(${trimmed} - ${offset}px)`;
    }
  }

  const px = resolveSizeToPixels(value);
  return Math.max(px - offset, 0);
};

/** 将 padding 值解析为垂直方向总像素（top + bottom） */
const resolveVerticalPadding = (value: number | string): number => {
  const toPixels = (token: string): number => {
    const trimmed = token.trim();
    if (!trimmed) return 0;
    return resolveSizeToPixels(trimmed);
  };

  if (typeof value === 'number') return value * 2;

  const tokens = value.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 0;
  if (tokens.length === 1) return toPixels(tokens[0]) * 2;
  if (tokens.length === 2) return toPixels(tokens[0]) * 2;
  if (tokens.length === 3) return toPixels(tokens[0]) + toPixels(tokens[2]);
  return toPixels(tokens[0]) + toPixels(tokens[2]);
};

/** 根据头尾区域是否存在，计算中间内容的圆角 */
const getWrapperRadius = (hasHeader: boolean, hasFooter: boolean) => {
  if (hasHeader && hasFooter) return 0;
  if (hasHeader) return '0 0 8px 8px';
  if (hasFooter) return '8px 8px 0 0';
  return 8;
};

/** 标题区总高：上下内边距 12 * 2 + 分隔线 1 + 单行文字 22 */
const HEADER_OFFSET = 47;
const DEFAULT_FOOTER_OFFSET = 60;
const RIGHT_FOOTER_OFFSET = 57;

// ─── 组件 ───

const AhModal: React.FC<IAhModalProps> = (props) => {
  const {
    style,
    width = '75%',
    height,
    loading = false,
    children,
    closable = true,
    rightFooter,
    bodyStyle,
    scrollY = false,
    scrollYHeight,
    scrollYStyles: scrollYStylesProp,
    scrollYPadding = 12,
    title,
    titleAfter,
    titleExtra,
    styles: stylesProp,
    footer,
    onCancel,
    modalRender: modalRenderProp,
    'data-testid': dataTestId,
    ...restModalProps
  } = props;

  const { token } = theme.useToken();
  const hasHeader = !!title;
  const hasFooter = !!(rightFooter || footer);

  // ─── 高度计算 ───
  const headerOffset = hasHeader ? HEADER_OFFSET : 0;
  const footerOffset = rightFooter ? RIGHT_FOOTER_OFFSET : hasFooter ? DEFAULT_FOOTER_OFFSET : 0;
  const offsetHeight = headerOffset + footerOffset;
  const verticalPadding = useMemo(() => resolveVerticalPadding(scrollYPadding), [scrollYPadding]);
  const bodyHeight = resolveHeightStyle(scrollYHeight ?? height, offsetHeight);
  const scrollBodyHeight = resolveHeightStyle(
    scrollYHeight ?? height,
    offsetHeight + verticalPadding
  );

  // ─── Modal.styles 合并（兼容已废弃的 bodyStyle） ───
  const mergedStyles = useMemo<
    ModalProps['styles'] & {
      body: React.CSSProperties;
    }
  >(() => {
    const baseBody: React.CSSProperties = scrollY
      ? {
          overflow: 'hidden',
          borderRadius: hasHeader ? '8px 8px 0 0' : 8,
          padding: 0,
          ...bodyStyle
        }
      : { padding: 8, ...bodyStyle };

    // 标题区的内边距和分隔线由 header 槽提供，字符串与节点标题一视同仁；调用方的 styles.header 优先
    const baseHeader: React.CSSProperties = hasHeader
      ? { padding: '12px 16px', margin: 0, borderBottom: `1px solid ${token.colorSplit}` }
      : {};

    if (typeof stylesProp === 'function') {
      // antd6 styles 支持函数形式，但类型定义中暂未覆盖
      const styleFn = stylesProp as (info: unknown) => Record<string, React.CSSProperties>;
      return ((info: unknown) => {
        const resolved = styleFn(info);
        return {
          ...resolved,
          header: { ...baseHeader, ...resolved?.header },
          body: { ...baseBody, ...resolved?.body },
          container: { padding: 0, ...resolved?.container }
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      }) as any;
    }

    return {
      ...stylesProp,
      header: { ...baseHeader, ...stylesProp?.header },
      body: { ...baseBody, ...stylesProp?.body },
      container: { padding: 0, ...stylesProp?.container }
    };
  }, [stylesProp, scrollY, hasHeader, bodyStyle, hasFooter, token.colorSplit]);

  // ─── 标题 ───（有 titleAfter / titleExtra 时组合渲染，其余原样输出）
  const titleNode = useMemo(() => {
    if (!title) return null;
    if (!titleAfter && !titleExtra) return title;
    return (
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <div>{title}</div>
          {titleAfter && (
            <div
              className="ah-modal-title-after"
              style={{ display: 'inline-flex', alignItems: 'center', fontWeight: 400 }}
            >
              {titleAfter}
            </div>
          )}
        </div>
        {titleExtra && (
          <div
            className="ah-modal-title-extra"
            style={{ display: 'inline-flex', alignItems: 'center', fontWeight: 400 }}
          >
            {titleExtra}
          </div>
        )}
      </div>
    );
  }, [title, titleAfter, titleExtra]);

  // ─── 滚动容器样式 ───
  const wrapperStyle = useMemo<React.CSSProperties>(
    () => ({
      borderRadius: getWrapperRadius(hasHeader, hasFooter),
      padding: scrollY ? 0 : 4,
      overflow: 'hidden',
      ...scrollYStylesProp
    }),
    [scrollY, scrollYStylesProp, hasHeader, hasFooter]
  );

  // ─── 内容区域样式 ───
  const contentStyle = useMemo<React.CSSProperties>(() => {
    if (scrollY) {
      return { height: scrollBodyHeight, padding: scrollYPadding, overflowY: 'auto' as const };
    }
    return bodyHeight !== undefined ? { height: bodyHeight } : {};
  }, [scrollY, bodyHeight, scrollBodyHeight, scrollYPadding]);

  // ─── data-testid 透传 ───
  // antd v6 会把 data-testid 放到 0×0 的 .ant-modal-root 上，导致 Playwright toBeVisible() 误判 hidden；
  // 通过 modalRender 挂到同时包裹 header / body / footer 的可见容器上
  const mergedModalRender = useMemo<ModalProps['modalRender']>(() => {
    if (!dataTestId) return modalRenderProp;
    return (node) => {
      const rendered = modalRenderProp ? modalRenderProp(node) : node;
      return <div data-testid={dataTestId}>{rendered}</div>;
    };
  }, [dataTestId, modalRenderProp]);

  // ─── 弹窗外层样式 ───
  const modalStyle = useMemo<React.CSSProperties>(
    () => ({
      width: width,
      ...(height ? { minHeight: height } : {}),
      ...style
    }),
    [width, height, style]
  );

  return (
    <Modal
      className="ah_modal"
      width={width}
      style={modalStyle}
      styles={mergedStyles}
      height={height}
      centered
      title={titleNode}
      closable={false}
      footer={footer ?? null}
      onCancel={onCancel}
      modalRender={mergedModalRender}
      {...restModalProps}
    >
      {closable && (
        <button
          type="button"
          onClick={onCancel}
          aria-label="关闭"
          className="ah-form-modal-close-button"
          style={{ border: 0, padding: 0 }}
        >
          <CloseOutlined />
        </button>
      )}
      <Spin spinning={loading} style={{ height: '100%' }}>
        <div style={wrapperStyle}>
          <div style={contentStyle}>{children}</div>
        </div>
      </Spin>
      {rightFooter && (
        <div
          className="ah_modal_footer"
          style={{
            padding: mergedStyles?.body?.padding ? '8px 0' : 12
          }}
        >
          {rightFooter}
        </div>
      )}
    </Modal>
  );
};

export default AhModal;
