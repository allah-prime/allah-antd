import dayjs from 'dayjs';
import { useCallback, useEffect, useState } from 'react';
import type {
  IReleaseItem,
  IReleaseUpdateTypeMeta,
  IReleaseWatermark,
  ReleaseFormat
} from './types';

export const RELEASE_SEEN_CHANGE_EVENT = 'ah-release-seen-changed';

/**
 * 权威更新类型字典（对齐 jyfw_ops.application_version.update_type）：
 * 1 主版本 / 重大更新，2 次版本 / 功能更新，3 修订 / 问题修复。
 */
export function getUpdateTypeMeta(
  updateType?: string | number | null
): IReleaseUpdateTypeMeta | null {
  const num = Number(updateType);
  if (num === 1) {
    return { label: '主版本', color: 'gold', tone: 'major', noticeLabel: '重大更新' };
  }
  if (num === 2) {
    return { label: '功能更新', color: 'blue', tone: 'minor', noticeLabel: '功能更新' };
  }
  if (num === 3) {
    return { label: '问题修复', color: 'default', tone: 'patch', noticeLabel: '问题修复' };
  }
  return null;
}

export function isFullHtmlContent(content?: string | null): boolean {
  const trimmed = (content || '').trim();
  return /^<!doctype\s+html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed);
}

export function detectReleaseFormat(description?: string | null): ReleaseFormat {
  const trimmed = (description || '').trim();
  const lower = trimmed.toLowerCase();
  if (isFullHtmlContent(trimmed)) {
    return 'full-html';
  }
  if (!trimmed.includes('```')) {
    for (const prefix of ['<h', '<p', '<ol', '<ul', '<div']) {
      if (lower.startsWith(prefix)) {
        return 'html-fragment';
      }
    }
  }
  return 'md-plus';
}

export function isPublishedVersion(
  version?: Pick<IReleaseItem, 'state' | 'releaseTime'> | null
): boolean {
  if (!version) return false;
  if (version.state !== undefined && Number(version.state) !== 1) {
    return false;
  }
  if (version.releaseTime) {
    const releaseMs = dayjs(version.releaseTime).valueOf();
    if (!Number.isNaN(releaseMs) && releaseMs > Date.now()) {
      return false;
    }
  }
  return true;
}

export function isMajorVersion(version?: Pick<IReleaseItem, 'updateType'> | null): boolean {
  return Number(version?.updateType) === 1;
}

export function stripHtmlAndMarkdown(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~|-]+/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractVersionHeadline(
  description?: string | null,
  fallbackVersion?: string
): { title: string; summary: string } {
  const raw = (description || '').trim();
  if (!raw) {
    return {
      title: fallbackVersion ? `版本 ${fallbackVersion} 更新` : '系统更新',
      summary: '暂无更新说明'
    };
  }

  let title = '';
  let body = raw;

  if (isFullHtmlContent(raw)) {
    const titleMatch = raw.match(/<(?:title|h[1-3])[^>]*>([\s\S]*?)<\/(?:title|h[1-3])>/i);
    if (titleMatch?.[1]) {
      title = stripHtmlAndMarkdown(titleMatch[1]);
    }
    const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    body = bodyMatch?.[1] || raw;
  } else {
    const htmlHeading = raw.match(/^\s*<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i);
    if (htmlHeading?.[1]) {
      title = stripHtmlAndMarkdown(htmlHeading[1]);
      body = raw.slice(htmlHeading[0].length).trim();
    } else {
      const mdHeading = raw.match(/^\s*#{1,4}\s+(.+?)(?:\r?\n|$)/);
      if (mdHeading?.[1]) {
        title = stripHtmlAndMarkdown(mdHeading[1]);
        body = raw.slice(mdHeading[0].length).trim();
      }
    }
  }

  const plainBody = stripHtmlAndMarkdown(body);
  if (!title) {
    const firstLine = plainBody.split(/\n+/)[0]?.trim() || '';
    title =
      firstLine.length > 0 && firstLine.length <= 60
        ? firstLine
        : fallbackVersion
          ? `版本 ${fallbackVersion} 更新`
          : '系统更新';
  }

  const summary =
    plainBody.length > 180 ? `${plainBody.slice(0, 180).trim()}...` : plainBody || title;

  return { title, summary };
}

export function formatDisplayVersion(version?: string | null): string {
  const v = (version || '').trim();
  if (!v) return '';
  return v.startsWith('v') || v.startsWith('V') ? v : `v${v}`;
}

export function formatShortGitHash(hash?: string | null): string {
  const trimmed = (hash || '').trim();
  if (!trimmed) return '';
  return trimmed.length > 8 ? trimmed.slice(0, 7) : trimmed;
}

export function resolveReleaseCommit(
  item?: { gitHash?: string | null; isCurrent?: boolean } | null,
  buildCommit?: { short: string; full: string } | null
): { short: string; full: string } | null {
  const itemHash = (item?.gitHash || '').trim();
  if (itemHash) {
    return {
      short: formatShortGitHash(itemHash),
      full: itemHash
    };
  }
  if (item?.isCurrent && buildCommit?.short) {
    return buildCommit;
  }
  return null;
}

export function formatReleaseDateShort(raw?: string | null): string {
  if (!raw) return '—';
  const d = dayjs(raw);
  return d.isValid() ? d.format('YYYY-MM-DD') : raw.replace('T', ' ').slice(0, 10);
}

export function formatReleaseDateFull(raw?: string | null): string {
  if (!raw) return '—';
  const d = dayjs(raw);
  return d.isValid() ? d.format('YYYY-MM-DD HH:mm') : raw.replace('T', ' ').slice(0, 16);
}

function normalizeVersionKey(v: string): string {
  const s = (v || '').trim();
  if (s.length > 1 && (s[0] === 'v' || s[0] === 'V') && s[1] >= '0' && s[1] <= '9') {
    return s.slice(1);
  }
  return s;
}

function parseSemverParts(v: string): { nums: number[]; pre: string } {
  let s = normalizeVersionKey(v);
  const plusIdx = s.indexOf('+');
  if (plusIdx >= 0) s = s.slice(0, plusIdx);
  let pre = '';
  const dashIdx = s.indexOf('-');
  if (dashIdx >= 0) {
    pre = s.slice(dashIdx + 1);
    s = s.slice(0, dashIdx);
  }
  const nums = s.split('.').map((part) => {
    const n = Number.parseInt(part.trim(), 10);
    return Number.isFinite(n) ? n : 0;
  });
  return { nums, pre };
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  const maxLen = Math.max(pa.nums.length, pb.nums.length);
  for (let i = 0; i < maxLen; i += 1) {
    const va = pa.nums[i] ?? 0;
    const vb = pb.nums[i] ?? 0;
    if (va !== vb) {
      return va > vb ? 1 : -1;
    }
  }
  if (pa.pre === pb.pre) return 0;
  if (!pa.pre) return 1;
  if (!pb.pre) return -1;
  return pa.pre > pb.pre ? 1 : -1;
}

export function getReleaseTimeMs(
  item?: Pick<IReleaseItem, 'releaseTime' | 'creTime'> | null
): number {
  const raw = item?.releaseTime || item?.creTime;
  if (!raw) return 0;
  const parsed = dayjs(raw);
  return parsed.isValid() ? parsed.valueOf() : 0;
}

export function sortReleaseItems(
  items: IReleaseItem[],
  mode: 'time' | 'semver' = 'time'
): IReleaseItem[] {
  const dedup = new Map<string, IReleaseItem>();
  for (const item of items) {
    const key = item.uniqueKey || item.id || item.version;
    if (key && !dedup.has(key)) {
      dedup.set(key, item);
    }
  }
  const sorted = Array.from(dedup.values()).sort((a, b) => {
    const tsA = getReleaseTimeMs(a);
    const tsB = getReleaseTimeMs(b);
    const verCmp = compareSemver(a.version, b.version);
    if (mode === 'semver') {
      if (verCmp !== 0) return -verCmp;
      if (tsA !== tsB) return tsB - tsA;
    } else {
      if (tsA !== tsB) return tsB - tsA;
      if (verCmp !== 0) return -verCmp;
    }
    return (b.uniqueKey || b.id).localeCompare(a.uniqueKey || a.id);
  });
  return sorted.map((item, idx) => ({ ...item, isCurrent: idx === 0 }));
}

export async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // HTTP 内网环境回退 execCommand
  }
  try {
    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function readReleaseWatermark(storageKey: string): IReleaseWatermark | null {
  if (!storageKey || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as Partial<IReleaseWatermark>;
      if (!parsed?.id) return null;
      return { id: String(parsed.id), timeMs: Number(parsed.timeMs) || 0 };
    }
    return { id: raw, timeMs: 0 };
  } catch {
    return null;
  }
}

export function writeReleaseWatermark(
  storageKey: string,
  item: Pick<IReleaseItem, 'id' | 'uniqueKey' | 'releaseTime' | 'creTime'> | string
): void {
  if (!storageKey || typeof window === 'undefined') return;
  const id = typeof item === 'string' ? item : item.uniqueKey || item.id;
  if (!id) return;
  const candidateTime = typeof item === 'string' ? 0 : getReleaseTimeMs(item);
  const current = readReleaseWatermark(storageKey);
  if (candidateTime > 0 && current && current.timeMs > candidateTime) {
    return;
  }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ id, timeMs: candidateTime }));
  } catch {
    // 存储不可用时静默降级
  }
  window.dispatchEvent(new CustomEvent(RELEASE_SEEN_CHANGE_EVENT, { detail: { storageKey, id } }));
}

export function isNewerThanWatermark(
  candidate: Pick<IReleaseItem, 'id' | 'uniqueKey' | 'releaseTime' | 'creTime'> | null | undefined,
  watermark: IReleaseWatermark | null
): boolean {
  const candidateId = candidate?.uniqueKey || candidate?.id;
  if (!candidateId) return false;
  if (!watermark) return true;
  if (candidateId === watermark.id || candidate?.id === watermark.id) return false;
  const candidateTime = getReleaseTimeMs(candidate);
  if (watermark.timeMs > 0 && candidateTime > 0) {
    return candidateTime > watermark.timeMs;
  }
  return true;
}

export function useReleaseSeen(
  storageKey: string,
  latestItem?: Pick<IReleaseItem, 'id' | 'uniqueKey' | 'releaseTime' | 'creTime'> | null
): {
  hasUnread: boolean;
  markSeen: (item?: Pick<IReleaseItem, 'id' | 'uniqueKey' | 'releaseTime' | 'creTime'> | string | null) => void;
} {
  const [tick, setTick] = useState(0);
  void tick;

  useEffect(() => {
    const onChanged = (event: Event): void => {
      if (event instanceof StorageEvent && event.key && event.key !== storageKey) {
        return;
      }
      if (
        event instanceof CustomEvent &&
        event.detail?.storageKey &&
        event.detail.storageKey !== storageKey
      ) {
        return;
      }
      setTick((t) => t + 1);
    };
    window.addEventListener('storage', onChanged);
    window.addEventListener(RELEASE_SEEN_CHANGE_EVENT, onChanged);
    return (): void => {
      window.removeEventListener('storage', onChanged);
      window.removeEventListener(RELEASE_SEEN_CHANGE_EVENT, onChanged);
    };
  }, [storageKey]);

  const markSeen = useCallback(
    (item?: Pick<IReleaseItem, 'id' | 'uniqueKey' | 'releaseTime' | 'creTime'> | string | null): void => {
      const target = item ?? latestItem;
      if (!target) return;
      writeReleaseWatermark(storageKey, target);
      setTick((t) => t + 1);
    },
    [latestItem, storageKey]
  );

  const hasUnread = latestItem ? isNewerThanWatermark(latestItem, readReleaseWatermark(storageKey)) : false;

  return { hasUnread, markSeen };
}
