import {
  AreaChartOutlined,
  ArrowRightOutlined,
  BarChartOutlined,
  CodeOutlined,
  DownloadOutlined,
  ExpandOutlined,
  ExportOutlined,
  LineChartOutlined,
  TableOutlined
} from '@ant-design/icons';
import type { CodeBlockRendererProps } from '@allahjs/tiptap';
import { Button, Flex, Modal, Segmented, Space, Spin, Table, Tag, Tooltip, Typography } from 'antd';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { exportChartImage } from '../utils/chartImageExport';
import { exportRowsToCsv } from '../utils/csvExport';
import {
  CodeFallbackView,
  MissingDependencyFallback,
  isMissingModuleError
} from '../utils/missingPeerUtils';
import { resolveSafeLink, triggerSafeNavigate } from '../utils/safeLink';

interface ChartMeta {
  unit?: string;
  subtitle?: string;
  sourcePath?: string;
  drilldownPrompt?: string;
  rawRows?: Array<Record<string, unknown>>;
}

type SwitchableChartType = 'column' | 'line' | 'area';
const SWITCHABLE_TYPES = new Set<string>(['column', 'bar', 'line', 'area']);
const DEFAULT_HEIGHT = 340;
const MODAL_HEIGHT = 500;

interface ParsedVis {
  raw: string | Record<string, unknown>;
  isObject: boolean;
  title?: string;
  chartType?: string;
  dataRows: Array<Record<string, unknown>>;
  meta?: ChartMeta;
}

function parseVisSpec(raw: string): ParsedVis {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    const meta = (
      obj._meta && typeof obj._meta === 'object' ? obj._meta : undefined
    ) as ChartMeta | undefined;
    const dataRows = Array.isArray(obj.data)
      ? obj.data.filter(
          (item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object'
        )
      : [];
    return {
      raw: obj,
      isObject: true,
      title: typeof obj.title === 'string' ? obj.title : undefined,
      chartType: typeof obj.type === 'string' ? obj.type : undefined,
      dataRows,
      meta
    };
  }
  return { raw: trimmed, isObject: false, dataRows: [] };
}

function buildRenderConfig(
  parsed: ParsedVis,
  overrideType: SwitchableChartType | null
): string | Record<string, unknown> {
  if (!parsed.isObject || typeof parsed.raw === 'string') {
    return parsed.raw;
  }
  const { _meta: _ignored, ...clean } = parsed.raw;
  void _ignored;
  if (!overrideType || overrideType === clean.type) {
    return clean;
  }
  const rows = parsed.dataRows.map((row) => {
    const next = { ...row };
    if (
      (overrideType === 'line' || overrideType === 'area') &&
      !('time' in next) &&
      'category' in next
    ) {
      next.time = next.category;
    }
    if (overrideType === 'column' && !('category' in next) && 'time' in next) {
      next.category = next.time;
    }
    return next;
  });
  return { ...clean, type: overrideType, data: rows };
}

function extractFallbackRows(parsed: ParsedVis): Array<Record<string, unknown>> {
  if (parsed.meta?.rawRows?.length) {
    return parsed.meta.rawRows;
  }
  if (parsed.dataRows.length) {
    return parsed.dataRows;
  }
  if (parsed.isObject && typeof parsed.raw === 'object') {
    if (parsed.chartType === 'liquid' && typeof parsed.raw.percent === 'number') {
      return [
        {
          指标: parsed.title || '达成率',
          达成率: `${(parsed.raw.percent * 100).toFixed(1)}%`
        }
      ];
    }
    if (
      parsed.chartType === 'dual-axes' &&
      Array.isArray(parsed.raw.categories) &&
      Array.isArray(parsed.raw.series)
    ) {
      const categories = parsed.raw.categories;
      const series = parsed.raw.series as Array<{ axisYTitle?: string; type?: string; data?: unknown[] }>;
      return categories.map((cat, idx) => {
        const row: Record<string, unknown> = { 分类: cat };
        series.forEach((s, sIdx) => {
          const key = s.axisYTitle || `系列${sIdx + 1}`;
          row[key] = Array.isArray(s.data) ? s.data[idx] : undefined;
        });
        return row;
      });
    }
  }
  return [];
}

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined) {
    return '';
  }
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

interface ChartCanvasProps {
  config: string | Record<string, unknown>;
  height: number;
  onStatus: (state: { loading: boolean; failed: boolean; missingDep: boolean }) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const ChartCanvas: React.FC<ChartCanvasProps> = ({ config, height, onStatus, containerRef }) => {
  const [width, setWidth] = useState<number>(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) {
      return;
    }
    let timer: number | undefined;
    const measure = () => {
      const nextWidth = Math.floor(el.clientWidth);
      if (nextWidth > 0) {
        setWidth((prev) => (Math.abs(prev - nextWidth) > 8 ? nextWidth : prev));
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 150);
    });
    observer.observe(el);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [containerRef]);

  useEffect(() => {
    let cancelled = false;
    let instance: {
      render: (cfg: string | Record<string, unknown>) => void;
      destroy: () => void;
    } | null = null;

    onStatus({ loading: true, failed: false, missingDep: false });

    import('@antv/gpt-vis')
      .then(({ GPTVis }) => {
        if (cancelled || !containerRef.current) {
          return;
        }
        const el = containerRef.current;
        const renderWidth = width || el.clientWidth || 520;
        instance = new GPTVis({
          container: el,
          width: renderWidth,
          height,
          theme: 'light'
        });
        if (cancelled) {
          instance.destroy();
          instance = null;
          return;
        }
        instance.render(config);
        onStatus({ loading: false, failed: false, missingDep: false });
      })
      .catch((error) => {
        instance?.destroy();
        instance = null;
        if (!cancelled) {
          onStatus({
            loading: false,
            failed: true,
            missingDep: isMissingModuleError(error, '@antv/gpt-vis')
          });
        }
      });

    return () => {
      cancelled = true;
      instance?.destroy();
      instance = null;
    };
  }, [config, height, width, containerRef, onStatus]);

  return (
    <div
      ref={containerRef}
      data-testid="markdown-gpt-vis"
      style={{ width: '100%', minHeight: height }}
    />
  );
};

export interface GptVisRendererProps extends CodeBlockRendererProps {
  onAsk?: (question: string) => void;
  onNavigate?: (href: string) => void;
}

/** vis-chart / vis 交互图表渲染器（动态加载 @antv/gpt-vis，完整支持 14 种图型与 _meta 工具栏） */
export const GptVisRenderer: React.FC<GptVisRendererProps> = ({
  language,
  code,
  editable,
  onSwitchToSource,
  onAsk,
  onNavigate
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const modalContainerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState({ loading: true, failed: false, missingDep: false });
  const [modalStatus, setModalStatus] = useState({
    loading: true,
    failed: false,
    missingDep: false
  });
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [overrideType, setOverrideType] = useState<SwitchableChartType | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  const parsedResult = useMemo(() => {
    try {
      return { ok: true as const, parsed: parseVisSpec(code) };
    } catch {
      return { ok: false as const, parsed: null };
    }
  }, [code]);

  const parsed = parsedResult.parsed;
  const renderConfig = useMemo(
    () => (parsed ? buildRenderConfig(parsed, overrideType) : code),
    [parsed, overrideType, code]
  );

  const handleStatus = useCallback(
    (next: { loading: boolean; failed: boolean; missingDep: boolean }) => {
      setStatus(next);
    },
    []
  );

  const handleModalStatus = useCallback(
    (next: { loading: boolean; failed: boolean; missingDep: boolean }) => {
      setModalStatus(next);
    },
    []
  );

  const tableRows = useMemo(() => {
    if (!parsed) {
      return [];
    }
    return extractFallbackRows(parsed).map((row, idx) => ({ __key: String(idx), ...row }));
  }, [parsed]);

  const tableColumns = useMemo(() => {
    if (!tableRows.length) {
      return [];
    }
    const keys = Object.keys(tableRows[0]).filter((k) => k !== '__key');
    return keys.map((key) => ({
      key,
      dataIndex: key,
      title: key,
      ellipsis: true,
      render: (value: unknown) => formatCellValue(value)
    }));
  }, [tableRows]);

  const drilldownLabels = useMemo(() => {
    if (!parsed?.meta?.drilldownPrompt || !parsed.dataRows.length) {
      return [];
    }
    const labels: string[] = [];
    for (const row of parsed.dataRows) {
      const val = row.category ?? row.time ?? row.name;
      if (val !== null && val !== undefined) {
        const text = String(val).trim();
        if (text && !labels.includes(text)) {
          labels.push(text);
        }
      }
      if (labels.length >= 8) {
        break;
      }
    }
    return labels;
  }, [parsed]);

  if (!parsedResult.ok || !parsed) {
    return (
      <CodeFallbackView
        lang={language}
        code={code}
        message="图表 JSON 格式异常，已回退为源码视图"
        onViewSource={editable ? onSwitchToSource : undefined}
      />
    );
  }

  if (status.missingDep) {
    return (
      <MissingDependencyFallback
        packageName="@antv/gpt-vis"
        label="交互图表"
        onViewSource={editable ? onSwitchToSource : undefined}
      />
    );
  }

  if (status.failed) {
    return (
      <CodeFallbackView
        lang={language}
        code={code}
        message="图表渲染失败，已回退为源码视图"
        onViewSource={editable ? onSwitchToSource : undefined}
      />
    );
  }

  const canSwitchType = Boolean(
    parsed.isObject && parsed.chartType && SWITCHABLE_TYPES.has(parsed.chartType)
  );
  const activeType: SwitchableChartType =
    overrideType ??
    (parsed.chartType === 'line' || parsed.chartType === 'area' ? parsed.chartType : 'column');
  const safeSource = resolveSafeLink(parsed.meta?.sourcePath);

  return (
    <div data-testid="markdown-gpt-vis-card" className="ah-md-plus-card">
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={8}
        className="ah-md-plus-card__header"
      >
        <Space size={8} wrap>
          <Typography.Text className="ah-md-plus-card__title">
            {parsed.title || '数据图表'}
          </Typography.Text>
          {parsed.meta?.unit ? <Tag>{`单位：${parsed.meta.unit}`}</Tag> : null}
          {parsed.meta?.subtitle ? (
            <Typography.Text type="secondary" className="ah-md-plus-card__meta">
              {parsed.meta.subtitle}
            </Typography.Text>
          ) : null}
        </Space>

        <Space size={4} wrap>
          {canSwitchType && viewMode === 'chart' ? (
            <Segmented
              size="small"
              data-testid="gpt-vis-type-switch"
              aria-label="切换图表类型"
              value={activeType}
              onChange={(val) => setOverrideType(val as SwitchableChartType)}
              options={[
                { value: 'column', icon: <BarChartOutlined />, title: '柱状图' },
                { value: 'line', icon: <LineChartOutlined />, title: '折线图' },
                { value: 'area', icon: <AreaChartOutlined />, title: '面积图' }
              ]}
            />
          ) : null}
          {tableRows.length > 0 ? (
            <Tooltip title={viewMode === 'chart' ? '查看明细表格' : '切回图表视图'}>
              <Button
                size="small"
                type={viewMode === 'table' ? 'primary' : 'text'}
                data-testid="gpt-vis-toggle-table"
                icon={viewMode === 'chart' ? <TableOutlined /> : <BarChartOutlined />}
                aria-label={viewMode === 'chart' ? '切换到数据表' : '切换到图表'}
                onClick={() => setViewMode((m) => (m === 'chart' ? 'table' : 'chart'))}
              />
            </Tooltip>
          ) : null}
          {viewMode === 'table' && tableRows.length > 0 ? (
            <Tooltip title="导出 CSV">
              <Button
                size="small"
                type="text"
                data-testid="gpt-vis-export-csv"
                icon={<DownloadOutlined />}
                aria-label="导出数据表格"
                onClick={() => {
                  const exportRows = tableRows.map((row) =>
                    Object.fromEntries(
                      Object.entries(row).map(([k, v]) => [k, formatCellValue(v)])
                    )
                  );
                  exportRowsToCsv(
                    parsed.title || 'chart-data',
                    tableColumns.map((c) => ({ key: String(c.key), title: String(c.title) })),
                    exportRows
                  );
                }}
              />
            </Tooltip>
          ) : (
            <>
              <Tooltip title="导出图片">
                <Button
                  size="small"
                  type="text"
                  data-testid="gpt-vis-export-image"
                  icon={<DownloadOutlined />}
                  aria-label="导出图表图片"
                  onClick={() => exportChartImage(containerRef.current, parsed.title || 'chart')}
                />
              </Tooltip>
              <Tooltip title="放大查看">
                <Button
                  size="small"
                  type="text"
                  data-testid="gpt-vis-zoom"
                  icon={<ExpandOutlined />}
                  aria-label="放大查看图表"
                  onClick={() => setZoomOpen(true)}
                />
              </Tooltip>
            </>
          )}
          {safeSource ? (
            <Tooltip title="打开关联页面">
              <Button
                size="small"
                type="text"
                data-testid="gpt-vis-open-source"
                icon={<ExportOutlined />}
                aria-label="打开来源页面"
                onClick={() => triggerSafeNavigate(safeSource, onNavigate)}
              />
            </Tooltip>
          ) : null}
          {editable ? (
            <Tooltip title="查看源码">
              <Button
                size="small"
                type="text"
                icon={<CodeOutlined />}
                aria-label="查看图表源码"
                onClick={onSwitchToSource}
              />
            </Tooltip>
          ) : null}
        </Space>
      </Flex>

      <div className="ah-md-plus-card__body">
        {viewMode === 'table' ? (
          <Table
            size="small"
            rowKey="__key"
            columns={tableColumns}
            dataSource={tableRows}
            pagination={
              tableRows.length > 8 ? { pageSize: 8, size: 'small', showSizeChanger: false } : false
            }
            scroll={{ x: 'max-content' }}
          />
        ) : (
          <>
            {status.loading ? (
              <div className="ah-md-plus-placeholder">
                <Spin size="small" />
                <span>图表加载中…</span>
              </div>
            ) : null}
            <div style={{ display: status.loading ? 'none' : 'block' }}>
              <ChartCanvas
                config={renderConfig}
                height={DEFAULT_HEIGHT}
                onStatus={handleStatus}
                containerRef={containerRef}
              />
            </div>
          </>
        )}
      </div>

      {drilldownLabels.length > 0 && parsed.meta?.drilldownPrompt ? (
        <div data-testid="gpt-vis-drilldown-bar" className="ah-md-plus-drill-bar">
          <Typography.Text type="secondary" className="ah-md-plus-card__meta">
            下钻分析：
          </Typography.Text>
          {drilldownLabels.map((label, idx) => (
            <button
              key={label}
              type="button"
              data-testid={`gpt-vis-drilldown-${idx}`}
              className="ah-md-plus-chip-btn"
              onClick={() => {
                const prompt = parsed.meta!.drilldownPrompt!.replace(/\{label\}/g, label);
                onAsk?.(prompt);
              }}
            >
              <span>{label}</span>
              <ArrowRightOutlined />
            </button>
          ))}
        </div>
      ) : null}

      <Modal
        open={zoomOpen}
        onCancel={() => setZoomOpen(false)}
        footer={null}
        width={920}
        destroyOnHidden
        title={parsed.title || '图表放大预览'}
      >
        {modalStatus.loading ? (
          <div className="ah-md-plus-placeholder">
            <Spin size="small" />
            <span>图表加载中…</span>
          </div>
        ) : null}
        <div style={{ display: modalStatus.loading ? 'none' : 'block' }}>
          <ChartCanvas
            config={renderConfig}
            height={MODAL_HEIGHT}
            onStatus={handleModalStatus}
            containerRef={modalContainerRef}
          />
        </div>
      </Modal>
    </div>
  );
};
