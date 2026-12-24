const SAFE_PATH_RE = /^\/[a-zA-Z0-9_/?=&.%-]{1,240}$/;
const SAFE_ANCHOR_RE = /^#[a-zA-Z0-9_\u4e00-\u9fff%.-]{1,120}$/;

/** 安全解码：非法百分号序列返回 undefined */
function safeDecode(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

/** 规整路径：多轮百分号解码 + 反斜杠转斜杠 + 折叠 . 与 .. 段，用于 /api 判定 */
function normalizePathForCheck(pathname: string): string | undefined {
  let current = pathname.split(/[?#]/, 1)[0];
  for (let i = 0; i < 3; i += 1) {
    const decoded = safeDecode(current);
    if (decoded === undefined) {
      return undefined;
    }
    if (decoded === current) {
      break;
    }
    current = decoded;
  }
  const segments: string[] = [];
  for (const seg of current.replace(/\\\\/g, '/').split('/')) {
    if (seg === '' || seg === '.') {
      continue;
    }
    if (seg === '..') {
      segments.pop();
      continue;
    }
    segments.push(seg);
  }
  return '/' + segments.join('/');
}

/** 判断路径是否指向后端 /api 或 /api/... 接口（大小写不敏感，已规整 .. 与百分号编码；无法解析视为 API 以拒绝） */
export function isApiPath(pathname: string): boolean {
  const normalized = normalizePathForCheck(pathname);
  if (normalized === undefined) {
    return true;
  }
  const lower = normalized.toLowerCase();
  return lower === '/api' || lower.startsWith('/api/');
}

/**
 * 站内安全链接白名单校验：
 * - 仅允许合法 #锚点 与非 /api 的站内相对路径 /...；
 * - 严格拦截 //、/\、http(s)://、javascript:、data:、vbscript: 等外链与危险协议。
 */
export function resolveSafeLink(href: string | undefined): string | undefined {
  if (!href) {
    return undefined;
  }
  const trimmed = href.trim();
  if (!trimmed) {
    return undefined;
  }
  if (trimmed.startsWith('#')) {
    return SAFE_ANCHOR_RE.test(trimmed) ? trimmed : undefined;
  }
  if (!trimmed.startsWith('/') || /^\/[\\/]/.test(trimmed)) {
    return undefined;
  }
  if (!SAFE_PATH_RE.test(trimmed)) {
    return undefined;
  }
  if (isApiPath(trimmed)) {
    return undefined;
  }
  return trimmed;
}

/** 校验通过后优先回调 onNavigate；否则对 #锚点 页内滚动，对 /... 新开标签页 */
export function triggerSafeNavigate(
  href: string | undefined,
  onNavigate?: (safeHref: string) => void
): boolean {
  const safeHref = resolveSafeLink(href);
  if (!safeHref) {
    return false;
  }
  if (onNavigate) {
    onNavigate(safeHref);
    return true;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  if (safeHref.startsWith('#')) {
    const targetId = safeDecode(safeHref.slice(1));
    if (targetId === undefined) {
      return false;
    }
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    return true;
  }
  window.open(safeHref, '_blank', 'noopener,noreferrer');
  return true;
}
