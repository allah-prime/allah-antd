import type { SlashSuggestionItem } from '@allahjs/tiptap';
import type { IMdPlusFeatures } from './types';

const CHART_TEMPLATE = JSON.stringify(
  {
    type: 'column',
    title: '月度趋势示例',
    data: [
      { category: '10月', value: 1200 },
      { category: '11月', value: 1560 },
      { category: '12月', value: 1890 }
    ],
    _meta: { unit: '次', subtitle: '支持柱/折/面积快切' }
  },
  null,
  2
);

const METRIC_TEMPLATE = JSON.stringify(
  {
    type: 'metric-cards',
    title: '核心指标',
    items: [
      { label: '总调用量', value: '4,650', unit: '次', delta: '+15.9%', trend: 'up' },
      { label: '平均耗时', value: '1.35', unit: '秒', delta: '-6.2%', trend: 'up' }
    ]
  },
  null,
  2
);

const TABLE_TEMPLATE = JSON.stringify(
  {
    type: 'interactive-table',
    title: '明细排行',
    columns: [
      { key: 'name', title: '名称' },
      { key: 'count', title: '次数', isNumeric: true },
      { key: 'share', title: '占比' }
    ],
    rows: [
      { name: '示例项 A', count: 2340, share: '50.3%' },
      { name: '示例项 B', count: 1460, share: '31.4%' }
    ]
  },
  null,
  2
);

const MERMAID_TEMPLATE = `graph TD
  A["开始"] --> B["处理"]
  B --> C["完成"]`;

const WIDGET_TEMPLATE = `<title>快速试算器</title>
<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
  <span>数值：<strong id="val">10</strong></span>
  <button id="btn" type="button" style="padding:4px 12px;border:1px solid #d9d9d9;border-radius:6px;background:#fff;cursor:pointer;">+1</button>
</div>
<script>
  var n = 10;
  document.getElementById('btn').addEventListener('click', function () {
    n += 1;
    document.getElementById('val').textContent = String(n);
  });
</script>`;

/** 生成 md-plus 斜杠快捷插入模板项（供 block / notion 模式使用） */
export function createMdPlusSlashItems(features?: IMdPlusFeatures): SlashSuggestionItem[] {
  const items: SlashSuggestionItem[] = [];

  if (features?.visChart !== false) {
    items.push({
      title: '交互图表',
      subtext: '插入 vis-chart 图表块',
      group: 'md-plus',
      keywords: ['chart', 'vis', '图表', '柱状图', '折线图'],
      onSelect: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertContent({
            type: 'codeBlock',
            attrs: { language: 'vis-chart' },
            content: [{ type: 'text', text: CHART_TEMPLATE }]
          })
          .run();
      }
    });
  }

  if (features?.uiCard !== false) {
    items.push({
      title: '指标卡',
      subtext: '插入 KPI 指标概览卡',
      group: 'md-plus',
      keywords: ['metric', 'kpi', 'card', '指标卡'],
      onSelect: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertContent({
            type: 'codeBlock',
            attrs: { language: 'ui-card' },
            content: [{ type: 'text', text: METRIC_TEMPLATE }]
          })
          .run();
      }
    });

    items.push({
      title: '明细表',
      subtext: '插入可搜索排序的明细表',
      group: 'md-plus',
      keywords: ['table', 'ui-card', '明细表'],
      onSelect: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertContent({
            type: 'codeBlock',
            attrs: { language: 'ui-card' },
            content: [{ type: 'text', text: TABLE_TEMPLATE }]
          })
          .run();
      }
    });
  }

  if (features?.callout !== false) {
    items.push({
      title: '提示块',
      subtext: '插入 GFM Callout 说明块',
      group: 'md-plus',
      keywords: ['callout', 'note', 'alert', '提示块'],
      onSelect: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertContent({
            type: 'blockquote',
            attrs: { calloutType: 'note' },
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '在此输入说明内容' }]
              }
            ]
          })
          .run();
      }
    });
  }

  if (features?.mermaid !== false) {
    items.push({
      title: '流程图',
      subtext: '插入 Mermaid 流程图',
      group: 'md-plus',
      keywords: ['mermaid', 'flow', '流程图'],
      onSelect: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertContent({
            type: 'codeBlock',
            attrs: { language: 'mermaid' },
            content: [{ type: 'text', text: MERMAID_TEMPLATE }]
          })
          .run();
      }
    });
  }

  if (features?.widgetHtml !== false) {
    items.push({
      title: '沙箱小工具',
      subtext: '插入 widget-html 隔离小工具',
      group: 'md-plus',
      keywords: ['widget', 'html', '小工具'],
      onSelect: ({ editor, range }) => {
        editor
          .chain()
          .focus()
          .deleteRange(range)
          .insertContent({
            type: 'codeBlock',
            attrs: { language: 'widget-html' },
            content: [{ type: 'text', text: WIDGET_TEMPLATE }]
          })
          .run();
      }
    });
  }

  return items;
}
