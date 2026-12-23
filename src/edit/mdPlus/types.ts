import type { CodeBlockRenderers } from '@allahjs/tiptap';

/** md-plus 各能力开关（全部默认开启） */
export interface IMdPlusFeatures {
  visChart?: boolean;
  uiCard?: boolean;
  widgetHtml?: boolean;
  mermaid?: boolean;
  infographic?: boolean;
  callout?: boolean;
  math?: boolean;
}

/** md-plus 配置项 */
export interface IMdPlusConfig {
  /** 子能力开关（未指定的项默认 true） */
  features?: IMdPlusFeatures;
  /** 交互组件发起追问时的回调（图表下钻、卡片按钮、表单提交、沙箱小工具 ask 等） */
  onAsk?: (question: string) => void;
  /** 站内安全相对路径跳转回调（未传时对 #锚点 页内定位，对 /... 新开标签页） */
  onNavigate?: (href: string) => void;
  /** 编辑态下是否使用 Monaco 弹窗编辑源码（默认 true） */
  monacoSourceModal?: boolean;
  /** 业务侧自定义围栏渲染器扩展槽（如 tui-*） */
  customRenderers?: CodeBlockRenderers;
  /** block / notion 模式下是否注入 /图表、/指标卡 等快捷斜杠模板（默认 true） */
  enableSlashItems?: boolean;
}
