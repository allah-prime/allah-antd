import type { CodeBlockRendererProps, CodeBlockRenderers } from '@allahjs/tiptap';
import React from 'react';
import './mdPlus.less';
import { GptVisRenderer } from './renderers/GptVisRenderer';
import { InfographicRenderer } from './renderers/InfographicRenderer';
import { MermaidRenderer } from './renderers/MermaidRenderer';
import { MonacoSourceModal } from './renderers/MonacoSourceModal';
import { UiCardRenderer } from './renderers/UiCardRenderer';
import { WidgetHtmlRenderer } from './renderers/WidgetHtmlRenderer';
import type { IMdPlusConfig } from './types';

export {
  AhHtmlSandbox,
  OFFLINE_HTML_CSP_META,
  buildSandboxedHtmlDocument,
  extractHtmlTitle,
  type IAhHtmlSandboxProps,
  type IBuildSandboxedHtmlOptions
} from './renderers/AhHtmlSandbox';
export { createMdPlusSlashItems } from './slashItems';
export type { IMdPlusConfig, IMdPlusFeatures } from './types';
export { exportChartImage } from './utils/chartImageExport';
export { exportRowsToCsv } from './utils/csvExport';
export { isApiPath, resolveSafeLink, triggerSafeNavigate } from './utils/safeLink';

/** 按配置生成 md-plus 代码块富视图渲染器映射（零外部 Store 耦合） */
export function createMdPlusRenderers(config?: IMdPlusConfig): CodeBlockRenderers {
  const features = config?.features;
  const onAsk = config?.onAsk;
  const onNavigate = config?.onNavigate;
  const sourceEditor = config?.monacoSourceModal !== false ? MonacoSourceModal : undefined;
  const renderers: CodeBlockRenderers = {};

  if (features?.visChart !== false) {
    const VisComp: React.FC<CodeBlockRendererProps> = (props) => (
      <GptVisRenderer {...props} onAsk={onAsk} onNavigate={onNavigate} />
    );
    const def = {
      label: '交互图表',
      render: VisComp,
      renderSourceEditor: sourceEditor
    };
    renderers['vis-chart'] = def;
    renderers.vis = def;
  }

  if (features?.uiCard !== false) {
    const CardComp: React.FC<CodeBlockRendererProps> = (props) => (
      <UiCardRenderer {...props} onAsk={onAsk} onNavigate={onNavigate} />
    );
    const def = {
      label: '受控卡片',
      render: CardComp,
      renderSourceEditor: sourceEditor
    };
    renderers['ui-card'] = def;
    renderers.ui_card = def;
    renderers.uicard = def;
    renderers['llm-ui'] = def;
    renderers.llm_ui = def;
    renderers['ai-ui'] = def;
    renderers.ai_ui = def;
  }

  if (features?.widgetHtml !== false) {
    const WidgetComp: React.FC<CodeBlockRendererProps> = (props) => (
      <WidgetHtmlRenderer {...props} onAsk={onAsk} />
    );
    const def = {
      label: '沙箱小工具',
      render: WidgetComp,
      renderSourceEditor: sourceEditor
    };
    renderers['widget-html'] = def;
    renderers['html-widget'] = def;
  }

  if (features?.mermaid !== false) {
    renderers.mermaid = {
      label: '流程图',
      render: MermaidRenderer,
      renderSourceEditor: sourceEditor
    };
  }

  if (features?.infographic !== false) {
    renderers.infographic = {
      label: '信息图',
      render: InfographicRenderer,
      renderSourceEditor: sourceEditor
    };
  }

  if (config?.customRenderers) {
    Object.assign(renderers, config.customRenderers);
  }

  return renderers;
}
