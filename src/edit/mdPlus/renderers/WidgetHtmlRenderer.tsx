import { CodeOutlined, ExpandOutlined, ExperimentOutlined, ReloadOutlined } from '@ant-design/icons';
import type { CodeBlockRendererProps } from '@allahjs/tiptap';
import { Button, Flex, Modal, Space, Tag, Tooltip, Typography } from 'antd';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CodeFallbackView } from '../utils/missingPeerUtils';

const MIN_HEIGHT = 160;
const MAX_HEIGHT = 820;
const DEFAULT_HEIGHT = 300;
const MODAL_HEIGHT = 640;

const CSP_META =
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

function extractWidgetTitle(rawHtml: string): string {
  const match = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) {
    return '交互式小工具';
  }
  const cleaned = match[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 40) : '交互式小工具';
}

function buildBridgeScript(widgetId: string): string {
  const safeId = JSON.stringify(widgetId);
  return `<script>
(function () {
  var WIDGET_ID = ${safeId};
  function reportHeight() {
    var root = document.getElementById('__md_widget_root__');
    var h = root
      ? Math.ceil(root.getBoundingClientRect().height)
      : Math.max(document.body ? document.body.scrollHeight : 0, 160);
    window.parent.postMessage({ type: 'md-widget:resize', id: WIDGET_ID, height: h }, '*');
  }
  function ask(prompt) {
    if (typeof prompt === 'string' && prompt.trim()) {
      window.parent.postMessage({ type: 'md-widget:ask', id: WIDGET_ID, prompt: prompt.trim().slice(0, 2000) }, '*');
    }
  }
  var api = { ask: ask };
  window.aiWidget = api;
  window.llmWidget = api;
  window.addEventListener('load', reportHeight);
  if (typeof ResizeObserver !== 'undefined') {
    var ro = new ResizeObserver(reportHeight);
    var target = document.getElementById('__md_widget_root__') || document.body;
    if (target) ro.observe(target);
  }
  setTimeout(reportHeight, 60);
})();
</script>`;
}

function buildSandboxedDocument(rawHtml: string, widgetId: string): string {
  // 先剥离 HTML 注释（含未闭合），避免注释里的假 <head>/<html> 干扰 CSP 注入与结构判断
  const trimmed = rawHtml.replace(/<!--[\s\S]*?-->/g, '').replace(/<!--[\s\S]*$/, '').trim();
  const bridge = buildBridgeScript(widgetId);
  const headInjection = `<meta charset="utf-8" />${CSP_META}${BASE_STYLES}`;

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

  return `<!doctype html>
<html lang="zh-CN">
<head>${headInjection}</head>
<body><div id="__md_widget_root__">${trimmed}</div>${bridge}</body>
</html>`;
}

export interface WidgetHtmlRendererProps extends CodeBlockRendererProps {
  onAsk?: (question: string) => void;
}

/**
 * widget-html / html-widget 严格沙箱小工具渲染器：
 * - 严格使用 sandbox="allow-scripts"（严禁 allow-same-origin）+ referrerPolicy="no-referrer"；
 * - 离线 CSP 禁止外网资源；
 * - ResizeObserver 测量真实内容高度并限幅 160px–820px；
 * - postMessage 桥接 window.aiWidget.ask / window.llmWidget.ask。
 */
export const WidgetHtmlRenderer: React.FC<WidgetHtmlRendererProps> = ({
  language,
  code,
  onAsk
}) => {
  const widgetId = useId();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const modalIframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(DEFAULT_HEIGHT);
  const [showSource, setShowSource] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const title = useMemo(() => extractWidgetTitle(code), [code]);
  const expectedId = `${widgetId}-${resetKey}`;
  const modalExpectedId = `${widgetId}-modal-${resetKey}`;

  const srcDoc = useMemo(() => buildSandboxedDocument(code, expectedId), [code, expectedId]);
  const modalSrcDoc = useMemo(
    () => (zoomOpen ? buildSandboxedDocument(code, modalExpectedId) : ''),
    [zoomOpen, code, modalExpectedId]
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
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
        payload.type === 'md-widget:resize' &&
        typeof payload.height === 'number' &&
        Number.isFinite(payload.height)
      ) {
        const clamped = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.ceil(payload.height) + 4));
        setHeight(clamped);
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
  }, [expectedId, modalExpectedId, onAsk]);

  if (!code.trim()) {
    return (
      <CodeFallbackView
        lang={language}
        code={code}
        message="小工具内容为空，已回退为源码视图"
      />
    );
  }

  return (
    <div data-testid="sandbox-widget-card" className="ah-md-plus-card">
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={8}
        className="ah-md-plus-card__header"
      >
        <Space size={8} wrap>
          <ExperimentOutlined style={{ color: 'var(--ant-color-primary)' }} />
          <Typography.Text className="ah-md-plus-card__title">{title}</Typography.Text>
          <Tag color="blue" style={{ marginInlineEnd: 0 }}>
            安全沙箱
          </Tag>
        </Space>
        <Space size={4}>
          <Tooltip title="重置交互状态">
            <Button
              size="small"
              type="text"
              data-testid="sandbox-widget-reset"
              icon={<ReloadOutlined />}
              aria-label="重置小工具"
              onClick={() => {
                setHeight(DEFAULT_HEIGHT);
                setResetKey((k) => k + 1);
              }}
            />
          </Tooltip>
          <Tooltip title={showSource ? '返回交互视图' : '查看源码'}>
            <Button
              size="small"
              type={showSource ? 'primary' : 'text'}
              data-testid="sandbox-widget-toggle-source"
              icon={<CodeOutlined />}
              aria-label={showSource ? '返回交互视图' : '查看小工具源码'}
              onClick={() => setShowSource((v) => !v)}
            />
          </Tooltip>
          <Tooltip title="放大预览">
            <Button
              size="small"
              type="text"
              data-testid="sandbox-widget-expand"
              icon={<ExpandOutlined />}
              aria-label="放大预览小工具"
              onClick={() => setZoomOpen(true)}
            />
          </Tooltip>
        </Space>
      </Flex>

      {showSource ? (
        <pre className="ah-md-plus-code-pre">
          <code>{code}</code>
        </pre>
      ) : (
        <iframe
          key={resetKey}
          ref={iframeRef}
          title={title}
          data-testid="sandbox-widget-iframe"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          referrerPolicy="no-referrer"
          className="ah-md-plus-iframe"
          style={{ height }}
        />
      )}

      <Modal
        open={zoomOpen}
        onCancel={() => setZoomOpen(false)}
        footer={null}
        width={960}
        destroyOnHidden
        title={title}
      >
        <iframe
          key={`modal-${resetKey}`}
          ref={modalIframeRef}
          title={`${title}（放大预览）`}
          sandbox="allow-scripts"
          srcDoc={modalSrcDoc}
          referrerPolicy="no-referrer"
          className="ah-md-plus-iframe"
          style={{ height: MODAL_HEIGHT }}
        />
      </Modal>
    </div>
  );
};
