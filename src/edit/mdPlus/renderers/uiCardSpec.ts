import { resolveSafeLink } from '../utils/safeLink';

export interface UiAction {
  label: string;
  kind: 'ask' | 'navigate' | 'copy';
  prompt?: string;
  href?: string;
  text?: string;
  primary?: boolean;
}

export interface MetricCardItem {
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  trend?: 'up' | 'down' | 'flat';
  note?: string;
  askPrompt?: string;
  href?: string;
}

export interface MetricCardsSpec {
  type: 'metric-cards';
  title?: string;
  subtitle?: string;
  sourcePath?: string;
  items: MetricCardItem[];
}

export interface InteractiveTableColumn {
  key: string;
  title: string;
  align?: 'left' | 'right' | 'center';
  isNumeric?: boolean;
}

export interface InteractiveTableSpec {
  type: 'interactive-table';
  title?: string;
  subtitle?: string;
  sourcePath?: string;
  columns: InteractiveTableColumn[];
  rows: Array<Record<string, string | number | boolean | null | undefined>>;
  searchable?: boolean;
  rowAction?: { label: string; askTemplate: string };
}

export interface DocumentCardSpec {
  type: 'document-card';
  title: string;
  docNo: string;
  status?: string;
  statusTone?: 'default' | 'processing' | 'success' | 'warning' | 'error';
  progress?: number;
  fields: Array<{ label: string; value: string }>;
  actions?: UiAction[];
}

export interface ActionFormField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'radio' | 'slider' | 'switch' | 'date';
  defaultValue?: string | number | boolean;
  placeholder?: string;
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  required?: boolean;
}

export interface ActionFormSpec {
  type: 'action-form';
  title: string;
  description?: string;
  submitLabel?: string;
  fields: ActionFormField[];
  promptTemplate: string;
}

export interface QuickActionsSpec {
  type: 'quick-actions';
  title?: string;
  actions: UiAction[];
}

export type InteractiveUiSpec =
  | MetricCardsSpec
  | InteractiveTableSpec
  | DocumentCardSpec
  | ActionFormSpec
  | QuickActionsSpec;

const ALLOWED_ACTION_KINDS = new Set(['ask', 'navigate', 'copy']);
const ALLOWED_TRENDS = new Set(['up', 'down', 'flat']);
const ALLOWED_STATUS_TONES = new Set(['default', 'processing', 'success', 'warning', 'error']);
const ALLOWED_FIELD_TYPES = new Set([
  'text',
  'number',
  'select',
  'radio',
  'slider',
  'switch',
  'date'
]);

const TYPE_ALIASES: Record<string, InteractiveUiSpec['type']> = {
  'metric-cards': 'metric-cards',
  metric_cards: 'metric-cards',
  metriccards: 'metric-cards',
  'interactive-table': 'interactive-table',
  interactive_table: 'interactive-table',
  interactivetable: 'interactive-table',
  'document-card': 'document-card',
  document_card: 'document-card',
  documentcard: 'document-card',
  'action-form': 'action-form',
  action_form: 'action-form',
  actionform: 'action-form',
  'quick-actions': 'quick-actions',
  quick_actions: 'quick-actions',
  quickactions: 'quick-actions'
};

const isPlainObject = (val: unknown): val is Record<string, unknown> =>
  Boolean(val) && typeof val === 'object' && !Array.isArray(val);

const safeStr = (val: unknown, maxLen = 200): string => {
  if (val === null || val === undefined) {
    return '';
  }
  return String(val).trim().slice(0, maxLen);
};

function cleanActions(raw: unknown, limit = 8): UiAction[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const result: UiAction[] = [];
  for (const item of raw.slice(0, limit)) {
    if (!isPlainObject(item)) {
      continue;
    }
    const label = safeStr(item.label ?? item.title ?? item.name, 60);
    const rawKind = safeStr(item.kind ?? item.type, 16).toLowerCase();
    if (!label || !ALLOWED_ACTION_KINDS.has(rawKind)) {
      continue;
    }
    const action: UiAction = {
      label,
      kind: rawKind as UiAction['kind']
    };
    if (item.primary === true) {
      action.primary = true;
    }
    if (rawKind === 'ask') {
      const prompt = safeStr(item.prompt ?? item.query ?? label, 500);
      if (!prompt) {
        continue;
      }
      action.prompt = prompt;
    } else if (rawKind === 'navigate') {
      const href = resolveSafeLink(safeStr(item.href ?? item.url ?? item.path, 240));
      if (!href) {
        continue;
      }
      action.href = href;
    } else if (rawKind === 'copy') {
      const text = safeStr(item.text ?? item.content ?? label, 2000);
      if (!text) {
        continue;
      }
      action.text = text;
    }
    result.push(action);
  }
  return result;
}

/** 解析并按 5 类受控白名单归一化 ui-card JSON */
export function parseUiCardSpec(rawCode: string): InteractiveUiSpec | null {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }
  if (!isPlainObject(parsed)) {
    return null;
  }
  const rawType = safeStr(parsed.type, 40).toLowerCase();
  const cardType = TYPE_ALIASES[rawType];
  if (!cardType) {
    return null;
  }

  if (cardType === 'metric-cards') {
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    const items: MetricCardItem[] = [];
    for (const entry of rawItems.slice(0, 12)) {
      if (!isPlainObject(entry)) {
        continue;
      }
      const label = safeStr(entry.label, 60);
      const value = safeStr(entry.value, 80);
      if (!label || !value) {
        continue;
      }
      const item: MetricCardItem = { label, value };
      const unit = safeStr(entry.unit, 24);
      const delta = safeStr(entry.delta, 40);
      const trend = safeStr(entry.trend, 12);
      const note = safeStr(entry.note, 120);
      const askPrompt = safeStr(entry.askPrompt, 300);
      const href = resolveSafeLink(safeStr(entry.href, 240));
      if (unit) item.unit = unit;
      if (delta) item.delta = delta;
      if (ALLOWED_TRENDS.has(trend)) item.trend = trend as MetricCardItem['trend'];
      if (note) item.note = note;
      if (askPrompt) item.askPrompt = askPrompt;
      if (href) item.href = href;
      items.push(item);
    }
    if (!items.length) {
      return null;
    }
    return {
      type: 'metric-cards',
      title: safeStr(parsed.title, 120) || undefined,
      subtitle: safeStr(parsed.subtitle, 160) || undefined,
      sourcePath: resolveSafeLink(safeStr(parsed.sourcePath, 240)),
      items
    };
  }

  if (cardType === 'interactive-table') {
    const rawCols = Array.isArray(parsed.columns) ? parsed.columns : [];
    const rawRows = Array.isArray(parsed.rows) ? parsed.rows : [];
    const columns: InteractiveTableColumn[] = [];
    for (const col of rawCols.slice(0, 15)) {
      if (!isPlainObject(col)) {
        continue;
      }
      const key = safeStr(col.key, 64);
      const title = safeStr(col.title ?? key, 60);
      if (!key || !title) {
        continue;
      }
      const align = safeStr(col.align, 12);
      columns.push({
        key,
        title,
        align:
          align === 'left' || align === 'right' || align === 'center' ? align : undefined,
        isNumeric: col.isNumeric === true
      });
    }
    if (!columns.length) {
      return null;
    }
    const rows: InteractiveTableSpec['rows'] = [];
    for (const row of rawRows.slice(0, 200)) {
      if (!isPlainObject(row)) {
        continue;
      }
      const cleaned: Record<string, string | number | boolean | null | undefined> = {};
      for (const col of columns) {
        const val = row[col.key];
        if (
          val === null ||
          val === undefined ||
          typeof val === 'number' ||
          typeof val === 'boolean'
        ) {
          cleaned[col.key] = val;
        } else {
          cleaned[col.key] = safeStr(val, 240);
        }
      }
      const safeHref = resolveSafeLink(safeStr(row._href, 240));
      if (safeHref) {
        cleaned._href = safeHref;
      }
      rows.push(cleaned);
    }
    let rowAction: InteractiveTableSpec['rowAction'];
    if (isPlainObject(parsed.rowAction)) {
      const label = safeStr(parsed.rowAction.label, 40);
      const askTemplate = safeStr(parsed.rowAction.askTemplate, 300);
      if (label && askTemplate) {
        rowAction = { label, askTemplate };
      }
    }
    return {
      type: 'interactive-table',
      title: safeStr(parsed.title, 120) || undefined,
      subtitle: safeStr(parsed.subtitle, 160) || undefined,
      sourcePath: resolveSafeLink(safeStr(parsed.sourcePath, 240)),
      columns,
      rows,
      searchable: parsed.searchable !== false,
      rowAction
    };
  }

  if (cardType === 'document-card') {
    const title = safeStr(parsed.title, 120);
    const docNo = safeStr(parsed.docNo, 80);
    const rawFields = Array.isArray(parsed.fields) ? parsed.fields : [];
    const fields: Array<{ label: string; value: string }> = [];
    for (const entry of rawFields.slice(0, 12)) {
      if (!isPlainObject(entry)) {
        continue;
      }
      const label = safeStr(entry.label, 60);
      const value = safeStr(entry.value, 200);
      if (label && value) {
        fields.push({ label, value });
      }
    }
    if (!title || !docNo || !fields.length) {
      return null;
    }
    const tone = safeStr(parsed.statusTone, 20);
    return {
      type: 'document-card',
      title,
      docNo,
      status: safeStr(parsed.status, 40) || undefined,
      statusTone: ALLOWED_STATUS_TONES.has(tone)
        ? (tone as DocumentCardSpec['statusTone'])
        : undefined,
      progress:
        typeof parsed.progress === 'number' &&
        Number.isFinite(parsed.progress) &&
        parsed.progress >= 0 &&
        parsed.progress <= 100
          ? Math.round(parsed.progress * 10) / 10
          : undefined,
      fields,
      actions: cleanActions(parsed.actions, 6)
    };
  }

  if (cardType === 'action-form') {
    const title = safeStr(parsed.title, 120);
    const promptTemplate = safeStr(parsed.promptTemplate, 500);
    const rawFields = Array.isArray(parsed.fields) ? parsed.fields : [];
    const fields: ActionFormField[] = [];
    for (const entry of rawFields.slice(0, 10)) {
      if (!isPlainObject(entry)) {
        continue;
      }
      const name = safeStr(entry.name, 40);
      const label = safeStr(entry.label ?? name, 60);
      const ftype = safeStr(entry.type, 16).toLowerCase();
      if (!name || !label || !ALLOWED_FIELD_TYPES.has(ftype)) {
        continue;
      }
      const field: ActionFormField = {
        name,
        label,
        type: ftype as ActionFormField['type']
      };
      if (
        typeof entry.defaultValue === 'string' ||
        typeof entry.defaultValue === 'number' ||
        typeof entry.defaultValue === 'boolean'
      ) {
        field.defaultValue = entry.defaultValue;
      }
      if (entry.placeholder) field.placeholder = safeStr(entry.placeholder, 80);
      if (entry.unit) field.unit = safeStr(entry.unit, 20);
      if (entry.required === true) field.required = true;
      if (ftype === 'select' || ftype === 'radio') {
        const opts = Array.isArray(entry.options)
          ? entry.options.slice(0, 20).map((o) => safeStr(o, 60)).filter(Boolean)
          : [];
        if (!opts.length) {
          continue;
        }
        field.options = opts;
      }
      if (ftype === 'number' || ftype === 'slider') {
        if (typeof entry.min === 'number' && Number.isFinite(entry.min)) field.min = entry.min;
        if (typeof entry.max === 'number' && Number.isFinite(entry.max)) field.max = entry.max;
        if (typeof entry.step === 'number' && Number.isFinite(entry.step)) field.step = entry.step;
      }
      fields.push(field);
    }
    if (!title || !promptTemplate || !fields.length) {
      return null;
    }
    return {
      type: 'action-form',
      title,
      description: safeStr(parsed.description, 240) || undefined,
      submitLabel: safeStr(parsed.submitLabel, 30) || undefined,
      fields,
      promptTemplate
    };
  }

  // quick-actions
  return {
    type: 'quick-actions',
    title: safeStr(parsed.title, 100) || undefined,
    actions: cleanActions(parsed.actions, 8)
  };
}
