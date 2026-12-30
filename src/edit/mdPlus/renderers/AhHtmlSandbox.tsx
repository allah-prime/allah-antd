import { CodeOutlined, ExpandOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Flex, Modal, Space, Tag, Tooltip, Typography } from 'antd';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import MonacoEditor from '../../Monaco/MonacoEditor';

const DEFAULT_MIN_HEIGHT = 160;
const DEFAULT_MAX_HEIGHT = 820;
const DEFAULT_HEIGHT = 300;
const MODAL_HEIGHT = 640;

export const OFFLINE_HTML_CSP_META =
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; font-src data:;" />';

const BASE_STYLES = `<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: rgba(0, 0, 0, 0.88);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif;
    font-size: 14px;
    line-height: 1.5714;
  }
  #__md_widget_root__ { padding: 12px; overflow-x: auto; }
</style>`;

export interface IBuildSandboxedHtmlOptions {
  /** 是否注入 ResizeObserver 高度自报脚本，默认 false */
  reportResize?: boolean;
  /** postMessage 类型前缀，默认 'md-widget' */
  messagePrefix?: string;
  /** 片段模式下是否包裹 #__md_widget_root__，默认 true */
  wrapRoot?: boolean;
}

export function extractHtmlTitle(rawHtml: string, fallback = '交互式小工具'): string {
  const match = (rawHtml || '').match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) {
    return fallback;
  }
  const cleaned = match[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 40) : fallback;
}

function buildBridgeScript(instanceId: string, options?: IBuildSandboxedHtmlOptions): string {
  const safeId = JSON.stringify(instanceId);
  const prefix = options?.messagePrefix || 'md-widget';
  const resizeBlock = options?.reportResize
    ? `
  function reportHeight() {
    var root = document.getElementById('__md_widget_root__');
    var h = root
      ? Math.ceil(root.getBoundingClientRect().height)
      : Math.max(document.body ? document.body.scrollHeight : 0, ${DEFAULT_MIN_HEIGHT});
    window.parent.postMessage({ type: ${JSON.stringify(`${prefix}:resize`)}, id: WIDGET_ID, height: h }, '*');
  }
  window.addEventListener('load', reportHeight);
  if (typeof ResizeObserver !== 'undefined') {
    var ro = new ResizeObserver(reportHeight);
    var target = document.getElementById('__md_widget_root__') || document.body;
    if (target) ro.observe(target);
  }
  setTimeout(reportHeight, 60);`
    : '';

  return `<script>
(function () {
  var WIDGET_ID = ${safeId};
  function ask(prompt) {
    if (typeof prompt === 'string' && prompt.trim()) {
      window.parent.postMessage({ type: ${JSON.stringify(`${prefix}:ask`)}, id: WIDGET_ID, prompt: prompt.trim().slice(0, 2000) }, '*');
    }
  }
  var api = { ask: ask };
  window.aiWidget = api;
  window.llmWidget = api;${resizeBlock}
})();
</script>`;
}

/**
 * 构建严格离线沙箱 HTML 文档：
 * - 先剥离 HTML 注释（含未闭合），避免注释内的伪造 <head>/<html> 绕过 CSP 注入；
 * - 注入离线 CSP，禁止外链脚本、样式、图片与网络请求；
 * - 注入 window.aiWidget.ask / window.llmWidget.ask 桥接脚本及可选高度自报。
 */
export function buildSandboxedHtmlDocument(
  rawHtml: string,
  instanceId: string,
  options?: IBuildSandboxedHtmlOptions
): string {
  const trimmed = (rawHtml || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!--[\s\S]*$/, '')
    .trim();
  const bridge = buildBridgeScript(instanceId, options);
  const headInjection = `<meta charset="utf-8" />${OFFLINE_HTML_CSP_META}${BASE_STYLES}`;

  if (/<html[\s>]/i.test(trimmed)) {
    let doc = trimmed;
    if (/<head[\s>]/i.test(doc)) {
      doc = doc.replace(/<head([^>]*)>/i, `<head$1>${headInjection}`);
    } else {
      doc = doc.replace(/<html([^>]*)>/i, `<html$1><head>${headInjection}</head>`);
    }
    if (/<\/body>/i.test(doc)) {
      return doc.replace(/<\/body>/i, `${bridge}</body>`);
    }
    return `${doc}${bridge}`;
  }

  const wrapRoot = options?.wrapRoot !== false;
  const bodyInner = wrapRoot ? `<div id="__md_widget_root__">${trimmed}</div>` : trimmed;
  return `<!doctype html>
<html lang="zh-CN">
<head>${headInjection}</head>
<body>${bodyInner}${bridge}</body>
</html>`;
}

export interface IAhHtmlSandboxProps {
  html: string;
  title?: string;
  /** 'auto' 开启 iframe 高度自报；也可直接传像素数值或 CSS 高度字符串 */
  height?: number | string | 'auto';
  minHeight?: number;
  maxHeight?: number;
  showToolbar?: boolean;
  tagLabel?: string;
  showSourceMode?: 'pre' | 'monaco';
  onAsk?: (prompt: string) => void;
  className?: string;
}

function normalizeHeight(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value;
}

/**
 * 通用离线 HTML 安全沙箱组件（全 HTML 文档预览、Wiki HTML、更新说明等共用）。
 * 严格使用 sandbox="allow-scripts"（严禁 allow-same-origin）+ referrerPolicy="no-referrer"。
 */
export const AhHtmlSandbox: React.FC<IAhHtmlSandboxProps> = ({
  html,
  title,
  height = 'auto',
  minHeight = DEFAULT_MIN_HEIGHT,
  maxHeight = DEFAULT_MAX_HEIGHT,
  showToolbar = true,
  tagLabel = '全 HTML · 离线沙箱',
  showSourceMode = 'pre',
  onAsk,
  className
}) => {
  const instanceId = useId();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const modalIframeRef = useRef<HTMLIFrameElement>(null);
  const [autoHeight, setAutoHeight] = useState(DEFAULT_HEIGHT);
  const [showSource, setShowSource] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const isAutoHeight = height === 'auto';
  const resolvedTitle = useMemo(
    () => title || extractHtmlTitle(html, 'HTML 离线沙箱'),
    [html, title]
  );
  const expectedId = `${instanceId}-${resetKey}`;
  const modalExpectedId = `${instanceId}-modal-${resetKey}`;

  const srcDoc = useMemo(
    () =>
      buildSandboxedHtmlDocument(html, expectedId, {
        reportResize: isAutoHeight,
        wrapRoot: isAutoHeight
      }),
    [html, expectedId, isAutoHeight]
  );
  const modalSrcDoc = useMemo(
    () =>
      fullscreenOpen
        ? buildSandboxedHtmlDocument(html, modalExpectedId, {
            reportResize: false,
            wrapRoot: isAutoHeight
          })
        : '',
    [fullscreenOpen, html, modalExpectedId, isAutoHeight]
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>): void => {
      const fromMain = event.source === iframeRef.current?.contentWindow;
      const fromModal = event.source === modalIframeRef.current?.contentWindow;
      if (!fromMain && !fromModal) {
        return;
      }
      if (!event.data || typeof event.data !== 'object') {
        return;
      }
      const payload = event.data as Record<string, unknown>;
      const validId = fromMain ? expectedId : modalExpectedId;
      if (payload.id !== validId) {
        return;
      }
      if (
        fromMain &&
        isAutoHeight &&
        payload.type === 'md-widget:resize' &&
        typeof payload.height === 'number' &&
        Number.isFinite(payload.height)
      ) {
        const clamped = Math.max(minHeight, Math.min(maxHeight, Math.ceil(payload.height) + 4));
        setAutoHeight(clamped);
        return;
      }
      if (payload.type === 'md-widget:ask' && typeof payload.prompt === 'string') {
        const cleaned = payload.prompt.trim().slice(0, 2000);
        if (cleaned) {
          onAsk?.(cleaned);
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [expectedId, modalExpectedId, isAutoHeight, minHeight, maxHeight, onAsk]);

  const containerStyle = isAutoHeight
    ? undefined
    : { height: normalizeHeight(height), display: 'flex', flexDirection: 'column' as const };

  return (
    <>
      <div
        className={`ah-md-plus-card ${className || ''}`.trim()}
        style={containerStyle}
      >
        {showToolbar && (
          <Flex
            justify="space-between"
            align="center"
            wrap="wrap"
            gap={8}
            className="ah-md-plus-card__header"
          >
            <Space size={6} wrap>
              <Tag color="geekblue" style={{ marginInlineEnd: 0 }}>
                {tagLabel}
              </Tag>
              {title && (
                <Typography.Text className="ah-md-plus-card__title">{title}</Typography.Text>
              )}
            </Space>
            <Space size={4}>
              <Tooltip title="重新运行">
                <Button
                  size="small"
                  type="text"
                  icon={<ReloadOutlined />}
                  onClick={() => {
                    setAutoHeight(DEFAULT_HEIGHT);
                    setResetKey((k) => k + 1);
                  }}
                >
                  重新运行
                </Button>
              </Tooltip>
              <Button
                size="small"
                type={showSource ? 'primary' : 'text'}
                icon={showSource ? <EyeOutlined /> : <CodeOutlined />}
                onClick={() => setShowSource((v) => !v)}
              >
                {showSource ? '返回预览' : '查看源码'}
              </Button>
              <Button
                size="small"
                type="text"
                icon={<ExpandOutlined />}
                onClick={() => setFullscreenOpen(true)}
              >
                全屏预览
              </Button>
            </Space>
          </Flex>
        )}

        <div style={isAutoHeight ? undefined : { flex: 1, minHeight: 0, position: 'relative' }}>
          {showSource ? (
            showSourceMode === 'monaco' ? (
              <MonacoEditor
                language="html"
                value={html || ''}
                height={isAutoHeight ? `${Math.max(autoHeight, 320)}px` : '100%'}
                border={false}
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  wordWrap: 'on',
                  fontSize: 13,
                  scrollBeyondLastLine: false
                }}
              />
            ) : (
              <pre className="ah-md-plus-code-pre">
                <code>{html}</code>
              </pre>
            )
          ) : (
            <iframe
              key={expectedId}
              ref={iframeRef}
              title={resolvedTitle}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              srcDoc={srcDoc}
              className="ah-md-plus-iframe"
              style={isAutoHeight ? { height: autoHeight } : { height: '100%' }}
            />
          )}
        </div>
      </div>

      <Modal
        open={fullscreenOpen}
        title={title ? `${title}（全 HTML 离线沙箱）` : '全 HTML 全屏预览'}
        width="92vw"
        footer={null}
        destroyOnHidden
        onCancel={() => setFullscreenOpen(false)}
        styles={{ body: { padding: 0, height: isAutoHeight ? MODAL_HEIGHT : '78vh' } }}
      >
        <iframe
          key={modalExpectedId}
          ref={modalIframeRef}
          title={title ? `${title}（全屏）` : `${resolvedTitle}（全屏）`}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          srcDoc={modalSrcDoc}
          className="ah-md-plus-iframe"
          style={{ height: '100%' }}
        />
      </Modal>
    </>
  );
};

export default AhHtmlSandbox;
