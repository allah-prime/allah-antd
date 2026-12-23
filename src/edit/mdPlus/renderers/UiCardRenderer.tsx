import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  CopyOutlined,
  DownloadOutlined,
  ExportOutlined,
  MessageOutlined,
  SearchOutlined,
  SendOutlined
} from '@ant-design/icons';
import type { CodeBlockRendererProps } from '@allahjs/tiptap';
import {
  Button,
  DatePicker,
  Descriptions,
  Flex,
  Input,
  InputNumber,
  Progress,
  Radio,
  Select,
  Slider,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
  message
} from 'antd';
import dayjs from 'dayjs';
import React, { useMemo, useState } from 'react';
import { exportRowsToCsv } from '../utils/csvExport';
import { CodeFallbackView } from '../utils/missingPeerUtils';
import { resolveSafeLink, triggerSafeNavigate } from '../utils/safeLink';
import {
  parseUiCardSpec,
  type ActionFormSpec,
  type DocumentCardSpec,
  type InteractiveTableSpec,
  type MetricCardsSpec,
  type QuickActionsSpec,
  type UiAction
} from './uiCardSpec';

const DELTA_ARROW_RE = /^[↑↓→▲▼↗↘]/;

function runAction(
  action: UiAction,
  onAsk?: (question: string) => void,
  onNavigate?: (href: string) => void
) {
  if (action.kind === 'ask' && action.prompt) {
    onAsk?.(action.prompt);
    return;
  }
  if (action.kind === 'navigate' && action.href) {
    triggerSafeNavigate(action.href, onNavigate);
    return;
  }
  if (action.kind === 'copy' && action.text) {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(action.text)
        .then(() => message.success('已复制到剪贴板'))
        .catch(() => message.warning('复制失败，请手动复制'));
    }
  }
}

const ActionButtons: React.FC<{
  actions: UiAction[];
  onAsk?: (q: string) => void;
  onNavigate?: (href: string) => void;
}> = ({ actions, onAsk, onNavigate }) => {
  // 遵循 design.md：同一决策区域最多只有一个 primary 按钮
  const primaryIndex = actions.findIndex((a) => a.primary);
  return (
    <Space size={8} wrap>
      {actions.map((action, idx) => {
        const icon =
          action.kind === 'navigate' ? (
            <ExportOutlined />
          ) : action.kind === 'copy' ? (
            <CopyOutlined />
          ) : (
            <SendOutlined />
          );
        return (
          <Button
            key={`${action.label}-${action.kind}-${action.href ?? action.prompt ?? action.text ?? ''}`}
            data-testid={`md-ui-action-${idx}`}
            size="small"
            type={idx === primaryIndex ? 'primary' : 'default'}
            icon={icon}
            onClick={() => runAction(action, onAsk, onNavigate)}
          >
            {action.label}
          </Button>
        );
      })}
    </Space>
  );
};

const MetricCardsView: React.FC<{
  spec: MetricCardsSpec;
  onAsk?: (q: string) => void;
  onNavigate?: (href: string) => void;
}> = ({ spec, onAsk, onNavigate }) => {
  const safeSource = resolveSafeLink(spec.sourcePath);
  return (
    <div className="ah-md-plus-card" data-testid="md-ui-metric-cards">
      {spec.title || spec.subtitle || safeSource ? (
        <Flex
          justify="space-between"
          align="center"
          wrap="wrap"
          gap={8}
          className="ah-md-plus-card__header"
        >
          <Space size={8} wrap>
            {spec.title ? (
              <Typography.Text className="ah-md-plus-card__title">{spec.title}</Typography.Text>
            ) : null}
            {spec.subtitle ? (
              <Typography.Text type="secondary" className="ah-md-plus-card__meta">
                {spec.subtitle}
              </Typography.Text>
            ) : null}
          </Space>
          {safeSource ? (
            <Button
              size="small"
              type="link"
              data-testid="md-ui-metric-source"
              icon={<ExportOutlined />}
              onClick={() => triggerSafeNavigate(safeSource, onNavigate)}
            >
              查看详情
            </Button>
          ) : null}
        </Flex>
      ) : null}
      <div className="ah-md-plus-metric-grid">
        {spec.items.map((item, idx) => {
          const trendColor =
            item.trend === 'up' ? 'success' : item.trend === 'down' ? 'error' : 'default';
          const TrendIcon =
            item.trend === 'up'
              ? ArrowUpOutlined
              : item.trend === 'down'
                ? ArrowDownOutlined
                : null;
          const deltaHasArrow = Boolean(item.delta && DELTA_ARROW_RE.test(item.delta.trim()));
          const safeHref = resolveSafeLink(item.href);
          return (
            <div
              key={`${item.label}-${item.value}-${item.href ?? item.unit ?? ''}`}
              data-testid={`md-ui-metric-item-${idx}`}
              className={`ah-md-plus-metric-tile${item.askPrompt ? ' ah-md-plus-metric-tile--clickable' : ''}`}
              onClick={() => {
                if (item.askPrompt) {
                  onAsk?.(item.askPrompt);
                }
              }}
            >
              <Flex justify="space-between" align="center" gap={4}>
                <Typography.Text type="secondary" className="ah-md-plus-card__meta">
                  {item.label}
                </Typography.Text>
                {safeHref ? (
                  <Tooltip title="打开关联页面">
                    <Button
                      size="small"
                      type="text"
                      data-testid={`md-ui-metric-link-${idx}`}
                      icon={<ExportOutlined />}
                      aria-label={`打开${item.label}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        triggerSafeNavigate(safeHref, onNavigate);
                      }}
                    />
                  </Tooltip>
                ) : null}
              </Flex>
              <Flex align="baseline" gap={4} style={{ marginTop: 4 }}>
                <Typography.Text className="ah-md-plus-metric-value">{item.value}</Typography.Text>
                {item.unit ? (
                  <Typography.Text type="secondary" className="ah-md-plus-card__meta">
                    {item.unit}
                  </Typography.Text>
                ) : null}
              </Flex>
              {item.delta || item.note ? (
                <Flex align="center" gap={8} wrap="wrap" style={{ marginTop: 8 }}>
                  {item.delta ? (
                    <Tag color={trendColor} style={{ marginInlineEnd: 0 }}>
                      {TrendIcon && !deltaHasArrow ? (
                        <TrendIcon style={{ marginInlineEnd: 4 }} />
                      ) : null}
                      {item.delta}
                    </Tag>
                  ) : null}
                  {item.note ? (
                    <Typography.Text type="secondary" className="ah-md-plus-card__meta">
                      {item.note}
                    </Typography.Text>
                  ) : null}
                </Flex>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

function compareCell(a: unknown, b: unknown, numeric?: boolean): number {
  const sa = a === null || a === undefined ? '' : String(a);
  const sb = b === null || b === undefined ? '' : String(b);
  if (numeric) {
    const na = Number(sa.replace(/,/g, ''));
    const nb = Number(sb.replace(/,/g, ''));
    if (Number.isFinite(na) && Number.isFinite(nb)) {
      return na - nb;
    }
  }
  return sa.localeCompare(sb, 'zh-Hans-CN');
}

const InteractiveTableView: React.FC<{
  spec: InteractiveTableSpec;
  onAsk?: (q: string) => void;
  onNavigate?: (href: string) => void;
}> = ({ spec, onAsk, onNavigate }) => {
  const [keyword, setKeyword] = useState('');
  const safeSource = resolveSafeLink(spec.sourcePath);

  const filteredRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list: Array<Record<string, unknown>> = spec.rows.map((row, idx) => ({
      ...row,
      __key: String(idx)
    }));
    if (!q) {
      return list;
    }
    return list.filter((row) =>
      spec.columns.some((col) =>
        String(row[col.key] ?? '')
          .toLowerCase()
          .includes(q)
      )
    );
  }, [spec.rows, spec.columns, keyword]);

  const columns = useMemo(() => {
    const base: Array<Record<string, unknown>> = spec.columns.map((col) => ({
      key: col.key,
      dataIndex: col.key,
      title: col.title,
      align: col.align ?? (col.isNumeric ? 'right' : 'left'),
      sorter: (a: Record<string, unknown>, b: Record<string, unknown>) =>
        compareCell(a[col.key], b[col.key], col.isNumeric),
      ellipsis: true
    }));
    const hasRowAction =
      Boolean(spec.rowAction?.label && spec.rowAction?.askTemplate) ||
      spec.rows.some((r) => typeof r._href === 'string' && Boolean(resolveSafeLink(r._href)));
    if (hasRowAction) {
      base.push({
        key: '__action',
        dataIndex: '__action',
        title: '操作',
        align: 'right',
        ellipsis: false,
        render: (_: unknown, record: Record<string, unknown>) => {
          const rowHref =
            typeof record._href === 'string' ? resolveSafeLink(record._href) : undefined;
          return (
            <Space size={4}>
              {spec.rowAction ? (
                <Button
                  size="small"
                  type="link"
                  data-testid={`md-ui-table-row-action-${String(record.__key ?? '')}`}
                  onClick={() => {
                    const prompt = spec.rowAction!.askTemplate.replace(/\{(\w+)\}/g, (_m, k) =>
                      String(record[k] ?? '')
                    );
                    onAsk?.(prompt);
                  }}
                >
                  {spec.rowAction.label}
                </Button>
              ) : null}
              {rowHref ? (
                <Button
                  size="small"
                  type="link"
                  icon={<ExportOutlined />}
                  data-testid={`md-ui-table-row-link-${String(record.__key ?? '')}`}
                  onClick={() => triggerSafeNavigate(rowHref, onNavigate)}
                >
                  详情
                </Button>
              ) : null}
            </Space>
          );
        }
      });
    }
    return base;
  }, [spec.columns, spec.rowAction, spec.rows, onAsk, onNavigate]);

  return (
    <div className="ah-md-plus-card" data-testid="md-ui-interactive-table">
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={8}
        className="ah-md-plus-card__header"
      >
        <Space size={8} wrap>
          <Typography.Text className="ah-md-plus-card__title">
            {spec.title || '数据明细'}
          </Typography.Text>
          <Tag style={{ marginInlineEnd: 0 }}>{`共 ${filteredRows.length} 条`}</Tag>
          {spec.subtitle ? (
            <Typography.Text type="secondary" className="ah-md-plus-card__meta">
              {spec.subtitle}
            </Typography.Text>
          ) : null}
        </Space>
        <Space size={8} wrap>
          {spec.searchable !== false ? (
            <Input
              size="small"
              allowClear
              data-testid="md-ui-table-search"
              prefix={<SearchOutlined />}
              placeholder="筛选关键字"
              aria-label="筛选表格关键字"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ width: 168 }}
            />
          ) : null}
          <Tooltip title="导出 CSV">
            <Button
              size="small"
              type="text"
              data-testid="md-ui-table-export"
              icon={<DownloadOutlined />}
              aria-label="导出明细 CSV"
              onClick={() => exportRowsToCsv(spec.title || 'table-data', spec.columns, filteredRows)}
            />
          </Tooltip>
          {safeSource ? (
            <Tooltip title="打开关联页面">
              <Button
                size="small"
                type="text"
                data-testid="md-ui-table-source"
                icon={<ExportOutlined />}
                aria-label="打开来源页面"
                onClick={() => triggerSafeNavigate(safeSource, onNavigate)}
              />
            </Tooltip>
          ) : null}
        </Space>
      </Flex>
      <div className="ah-md-plus-card__body">
        <Table
          size="small"
          rowKey="__key"
          columns={columns as any}
          dataSource={filteredRows}
          pagination={
            filteredRows.length > 8 ? { pageSize: 8, size: 'small', showSizeChanger: false } : false
          }
          scroll={{ x: 'max-content' }}
        />
      </div>
    </div>
  );
};

const DocumentCardView: React.FC<{
  spec: DocumentCardSpec;
  onAsk?: (q: string) => void;
  onNavigate?: (href: string) => void;
}> = ({ spec, onAsk, onNavigate }) => (
  <div className="ah-md-plus-card" data-testid="md-ui-document-card">
    <Flex
      justify="space-between"
      align="center"
      wrap="wrap"
      gap={8}
      className="ah-md-plus-card__header"
    >
      <Space size={8} wrap>
        <Typography.Text className="ah-md-plus-card__title">{spec.title}</Typography.Text>
        <Tag style={{ marginInlineEnd: 0 }}>{spec.docNo}</Tag>
      </Space>
      {spec.status ? (
        <Tag color={spec.statusTone || 'default'} style={{ marginInlineEnd: 0 }}>
          {spec.status}
        </Tag>
      ) : null}
    </Flex>
    <div className="ah-md-plus-card__body">
      {typeof spec.progress === 'number' ? (
        <div style={{ marginBottom: 12 }}>
          <Progress percent={spec.progress} size="small" />
        </div>
      ) : null}
      <Descriptions
        size="small"
        column={{ xs: 1, sm: 2, md: 2 }}
        items={spec.fields.map((f, idx) => ({
          key: `${f.label}-${idx}`,
          label: f.label,
          children: f.value
        }))}
      />
      {spec.actions?.length ? (
        <div className="ah-md-plus-card__footer">
          <ActionButtons actions={spec.actions} onAsk={onAsk} onNavigate={onNavigate} />
        </div>
      ) : null}
    </div>
  </div>
);

const ActionFormView: React.FC<{
  spec: ActionFormSpec;
  onAsk?: (q: string) => void;
}> = ({ spec, onAsk }) => {
  const initialValues = useMemo(() => {
    const map: Record<string, string | number | boolean> = {};
    for (const field of spec.fields) {
      if (field.defaultValue !== undefined) {
        map[field.name] = field.defaultValue;
      } else if (field.type === 'switch') {
        map[field.name] = false;
      } else if (field.type === 'slider') {
        map[field.name] = field.min ?? 0;
      } else {
        map[field.name] = '';
      }
    }
    return map;
  }, [spec.fields]);

  const [values, setValues] = useState<Record<string, string | number | boolean>>(initialValues);

  const updateField = (name: string, val: string | number | boolean) => {
    setValues((prev) => ({ ...prev, [name]: val }));
  };

  const handleSubmit = () => {
    for (const field of spec.fields) {
      if (field.required) {
        const val = values[field.name];
        if (val === '' || val === undefined || val === null) {
          message.warning(`请先填写「${field.label}」`);
          return;
        }
      }
    }
    const prompt = spec.promptTemplate.replace(/\{(\w+)\}/g, (_match, key: string) => {
      const val = values[key];
      if (typeof val === 'boolean') {
        return val ? '是' : '否';
      }
      return val === null || val === undefined ? '' : String(val);
    });
    onAsk?.(prompt);
  };

  return (
    <div className="ah-md-plus-card" data-testid="md-ui-action-form">
      <div className="ah-md-plus-card__header">
        <Typography.Text className="ah-md-plus-card__title">{spec.title}</Typography.Text>
        {spec.description ? (
          <div>
            <Typography.Text type="secondary" className="ah-md-plus-card__meta">
              {spec.description}
            </Typography.Text>
          </div>
        ) : null}
      </div>
      <Flex vertical gap={12} className="ah-md-plus-card__body">
        {spec.fields.map((field) => {
          const val = values[field.name];
          return (
            <Flex key={field.name} vertical gap={4}>
              <Typography.Text>
                {field.label}
                {field.required ? <span className="ah-md-plus-required-mark">*</span> : null}
                {field.type === 'slider' ? (
                  <Typography.Text strong style={{ marginInlineStart: 8 }}>
                    {`${String(val ?? '')}${field.unit || ''}`}
                  </Typography.Text>
                ) : null}
              </Typography.Text>
              {field.type === 'text' ? (
                <Input
                  size="small"
                  data-testid={`md-ui-form-field-${field.name}`}
                  value={String(val ?? '')}
                  placeholder={field.placeholder}
                  onChange={(e) => updateField(field.name, e.target.value)}
                />
              ) : null}
              {field.type === 'number' ? (
                <InputNumber
                  size="small"
                  data-testid={`md-ui-form-field-${field.name}`}
                  style={{ width: '100%' }}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={typeof val === 'number' ? val : undefined}
                  placeholder={field.placeholder}
                  addonAfter={field.unit}
                  onChange={(next) => updateField(field.name, next ?? '')}
                />
              ) : null}
              {field.type === 'select' ? (
                <Select
                  size="small"
                  data-testid={`md-ui-form-field-${field.name}`}
                  value={val ? String(val) : undefined}
                  placeholder={field.placeholder || '请选择'}
                  options={(field.options || []).map((opt) => ({ label: opt, value: opt }))}
                  onChange={(next) => updateField(field.name, next)}
                />
              ) : null}
              {field.type === 'radio' ? (
                <Radio.Group
                  size="small"
                  data-testid={`md-ui-form-field-${field.name}`}
                  value={String(val ?? '')}
                  options={(field.options || []).map((opt) => ({ label: opt, value: opt }))}
                  onChange={(e) => updateField(field.name, e.target.value)}
                />
              ) : null}
              {field.type === 'slider' ? (
                <Slider
                  data-testid={`md-ui-form-field-${field.name}`}
                  min={field.min ?? 0}
                  max={field.max ?? 100}
                  step={field.step ?? 1}
                  value={typeof val === 'number' ? val : (field.min ?? 0)}
                  onChange={(next) => updateField(field.name, next)}
                />
              ) : null}
              {field.type === 'switch' ? (
                <Switch
                  size="small"
                  data-testid={`md-ui-form-field-${field.name}`}
                  checked={Boolean(val)}
                  onChange={(checked) => updateField(field.name, checked)}
                />
              ) : null}
              {field.type === 'date' ? (
                <DatePicker
                  size="small"
                  data-testid={`md-ui-form-field-${field.name}`}
                  style={{ width: '100%' }}
                  value={typeof val === 'string' && val ? dayjs(val) : null}
                  onChange={(_d, dateString) =>
                    updateField(field.name, Array.isArray(dateString) ? dateString[0] : dateString)
                  }
                />
              ) : null}
            </Flex>
          );
        })}
        <Flex justify="flex-end" gap={8}>
          <Button
            size="small"
            data-testid="md-ui-form-reset"
            onClick={() => setValues(initialValues)}
          >
            重置
          </Button>
          <Button
            size="small"
            type="primary"
            data-testid="md-ui-form-submit"
            icon={<SendOutlined />}
            onClick={handleSubmit}
          >
            {spec.submitLabel || '应用并查询'}
          </Button>
        </Flex>
      </Flex>
    </div>
  );
};

const QuickActionsView: React.FC<{
  spec: QuickActionsSpec;
  onAsk?: (q: string) => void;
  onNavigate?: (href: string) => void;
}> = ({ spec, onAsk, onNavigate }) => {
  if (!spec.actions.length) {
    return null;
  }
  const primaryIndex = spec.actions.findIndex((a) => a.primary);
  return (
    <div className="ah-md-plus-qa-wrap" data-testid="md-ui-quick-actions">
      {spec.title ? (
        <div className="ah-md-plus-qa-heading">
          <MessageOutlined />
          <span>{spec.title}</span>
        </div>
      ) : null}
      <Flex wrap="wrap" gap={8}>
        {spec.actions.map((action, idx) => (
          <button
            key={`${action.label}-${action.kind}-${action.href ?? action.prompt ?? action.text ?? ''}`}
            type="button"
            data-testid={`md-ui-quick-action-${idx}`}
            className={`ah-md-plus-chip-btn${idx === primaryIndex ? ' ah-md-plus-chip-btn--primary' : ''}`}
            onClick={() => runAction(action, onAsk, onNavigate)}
          >
            {action.kind === 'navigate' ? (
              <ExportOutlined />
            ) : action.kind === 'copy' ? (
              <CopyOutlined />
            ) : null}
            <span>{action.label}</span>
            {action.kind === 'ask' ? <ArrowRightOutlined /> : null}
          </button>
        ))}
      </Flex>
    </div>
  );
};

export interface UiCardRendererProps extends CodeBlockRendererProps {
  onAsk?: (question: string) => void;
  onNavigate?: (href: string) => void;
}

/** ui-card / llm-ui / ai-ui 受控交互卡片渲染器（原生 Antd v6） */
export const UiCardRenderer: React.FC<UiCardRendererProps> = ({
  language,
  code,
  editable,
  onSwitchToSource,
  onAsk,
  onNavigate
}) => {
  const spec = useMemo(() => parseUiCardSpec(code), [code]);

  if (!spec) {
    return (
      <CodeFallbackView
        lang={language}
        code={code}
        message="受控卡片 JSON 格式异常或类型不受支持，已回退为源码视图"
        onViewSource={editable ? onSwitchToSource : undefined}
      />
    );
  }

  switch (spec.type) {
    case 'metric-cards':
      return <MetricCardsView spec={spec} onAsk={onAsk} onNavigate={onNavigate} />;
    case 'interactive-table':
      return <InteractiveTableView spec={spec} onAsk={onAsk} onNavigate={onNavigate} />;
    case 'document-card':
      return <DocumentCardView spec={spec} onAsk={onAsk} onNavigate={onNavigate} />;
    case 'action-form':
      return <ActionFormView spec={spec} onAsk={onAsk} />;
    case 'quick-actions':
      return <QuickActionsView spec={spec} onAsk={onAsk} onNavigate={onNavigate} />;
    default:
      return <CodeFallbackView lang={language} code={code} />;
  }
};
