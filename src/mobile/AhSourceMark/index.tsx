import { Button, Dialog, Input, Popup, Selector } from 'antd-mobile';
import { CloseOutline, RightOutline } from 'antd-mobile-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  chipColorStyle,
  COLOR_DOT_ACTIVE_STYLE,
  COLOR_DOT_STYLE,
  DEFAULT_CUSTOM_COLOR_OPTIONS,
  findPresetGroupTitle,
  MOBILE_CHIP_BASE,
  normalizeMarkGroups,
  resolveCustomDefaultColor,
  summaryTagColorProp,
  tagAccentStyle
} from './tagMeta';
import type { AhMobileSourceMarkConfirmDetail, AhMobileSourceMarkProps } from './types';
import './index.less';

/** 弹窗内「添加」后、确认前暂存的自定义项（对齐 PC `PendingTag`） */
type PendingCustom = {
  groupKey: string;
  name: string;
  color?: string;
};

const EDITOR_POPUP_BODY_STYLE: React.CSSProperties = {
  borderRadius: '16px 16px 0 0',
  padding: 0,
  maxHeight: '88vh',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden'
};

function summaryClass(disabled: boolean | undefined, saving: boolean) {
  let cls = 'ah-source-mark__summary';
  if (disabled) {
    cls += ' ah-source-mark__summary--disabled';
  }
  if (saving) {
    cls += ' ah-source-mark__summary--saving';
  }
  return cls;
}

/**
 * 移动端来源标记。
 *
 * - 摘要卡片展示已选；点击进入唯一一层底弹编辑，无嵌套弹窗。
 * - 行为对齐 PC：分组内多选、自定义先入待选区、`确认添加` 后合并 value 并触发 `onConfirm`。
 * - 数据由静态 `groups` 注入；`onConfirm` 的 `detail.customs` 供业务落库（等价 PC `addTag`）。
 */
const AhMobileSourceMark: React.FC<AhMobileSourceMarkProps> = ({
  groups,
  value,
  onChange,
  onConfirm,
  confirmOnSummaryRemove = true,
  disabled,
  hint,
  title = '标记',
  adjustButtonText = '编辑',
  emptyText = '点击添加标记',
  allowCustom = true,
  customSectionTitle = '没有合适的？添加新标签',
  customPendingHint = '加入待选后，点底部确认添加写入。',
  maxCustomLength = 16,
  confirmButtonText = '确认添加',
  badges,
  showSearch = false,
  primaryColor,
  customColorOptions,
  allowCustomColor = true,
  tagColorMap,
  tagCategoryMap,
  confirmBeforeSummaryRemove = true,
  tagSelectorColumns: _tagSelectorColumns = 2,
  customCategoryColumns = 3
}) => {
  void _tagSelectorColumns;

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [pendingCustom, setPendingCustom] = useState<PendingCustom[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [customGroupKey, setCustomGroupKey] = useState('');
  const [customHint, setCustomHint] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [customPickColor, setCustomPickColor] = useState('');
  const openSnapshotRef = useRef<string[]>([]);

  const colorPalette = useMemo(() => {
    if (customColorOptions !== undefined) {
      return customColorOptions;
    }
    return DEFAULT_CUSTOM_COLOR_OPTIONS;
  }, [customColorOptions]);

  const showCustomColorPicker = allowCustomColor && colorPalette.length > 0;

  const addableGroups = useMemo(
    () => groups.filter(group => group.allowAdd !== false),
    [groups]
  );

  const activeCustomKey = customGroupKey || addableGroups[0]?.key || '';

  const { tagMetaMap, normalizedGroups } = useMemo(
    () => normalizeMarkGroups(groups),
    [groups]
  );

  const tagLabelOf = (key: string) => tagMetaMap.get(key)?.label ?? key;

  const tagColorOf = (key: string) => {
    const preset = tagMetaMap.get(key)?.color;
    if (preset) {
      return preset;
    }
    if (tagColorMap?.[key]) {
      return tagColorMap[key];
    }
    const custom = pendingCustom.find(item => item.name === key);
    if (custom?.color) {
      return custom.color;
    }
    if (custom) {
      const group = groups.find(entry => entry.key === custom.groupKey);
      return group?.tagColor ?? primaryColor;
    }
    return primaryColor;
  };

  const rootStyle = primaryColor ? tagAccentStyle(primaryColor) : undefined;

  const groupTitle = (groupKey: string) =>
    groups.find(group => group.key === groupKey)?.title || groupKey;

  const customMeta = (name: string) =>
    pendingCustom.find(item => item.name === name);

  const tagCategoryLabel = (tagKey: string) => {
    const preset = findPresetGroupTitle(tagKey, normalizedGroups);
    if (preset) {
      return preset;
    }
    const pending = customMeta(tagKey);
    if (pending) {
      return groupTitle(pending.groupKey);
    }
    return tagCategoryMap?.[tagKey];
  };

  useEffect(() => {
    if (!activeCustomKey) {
      return;
    }
    setCustomPickColor(resolveCustomDefaultColor(activeCustomKey, groups, primaryColor, colorPalette));
  }, [activeCustomKey, groups, primaryColor, colorPalette]);

  const categorySelectorOptions = useMemo(
    () => addableGroups.map(group => ({ label: group.title, value: group.key })),
    [addableGroups]
  );

  const renderCustomColorDot = (color: string) => {
    const active = customPickColor === color;
    return (
      <button
        key={color}
        type="button"
        className="ah-source-mark__color-dot-btn"
        aria-label={`颜色 ${color}`}
        aria-pressed={active}
        data-testid={`ah-source-mark-custom-color-${color}`}
        style={{
          ...COLOR_DOT_STYLE,
          backgroundColor: color,
          ...(active ? COLOR_DOT_ACTIVE_STYLE : undefined)
        }}
        onClick={() => setCustomPickColor(color)}
      />
    );
  };

  const closeEditor = () => {
    if (saving) return;
    setOpen(false);
    setSearch('');
  };

  const draftDirty = () => {
    const draftSorted = [...new Set(draft)].sort().join('|');
    const snapshotSorted = [...new Set(openSnapshotRef.current)].sort().join('|');
    return draftSorted !== snapshotSorted || pendingCustom.length > 0;
  };

  const requestCloseEditor = () => {
    if (saving) {
      return;
    }
    if (!draftDirty()) {
      closeEditor();
      return;
    }
    Dialog.confirm({
      title: '放弃修改？',
      content: '未点完成，更改不会保存',
      confirmText: '放弃',
      cancelText: '继续编辑',
      onConfirm: closeEditor
    });
  };

  const openEditor = () => {
    if (disabled) return;
    const nextDraft = [...value];
    openSnapshotRef.current = [...value];
    setDraft(nextDraft);
    setPendingCustom([]);
    setCustomInput('');
    const firstKey = addableGroups[0]?.key || '';
    setCustomGroupKey(firstKey);
    setCustomPickColor(resolveCustomDefaultColor(firstKey, groups, primaryColor, colorPalette));
    setCustomHint('');
    setSearch('');
    setOpen(true);
  };

  const persistValue = async (next: string[], detail?: AhMobileSourceMarkConfirmDetail) => {
    if (onConfirm) {
      setSaving(true);
      try {
        await onConfirm(next, detail);
      } catch {
        return false;
      } finally {
        setSaving(false);
      }
    }
    onChange(next);
    return true;
  };

  const applySummaryRemove = (tag: string) => {
    const next = value.filter(item => item !== tag);
    const shouldPersist = Boolean(onConfirm) && confirmOnSummaryRemove;
    if (shouldPersist) {
      void persistValue(next, { customs: [] });
      return;
    }
    onChange(next);
  };

  const removeSummaryTag = (tag: string, event: React.MouseEvent) => {
    event.stopPropagation();
    if (disabled || saving) {
      return;
    }
    if (confirmBeforeSummaryRemove) {
      Dialog.confirm({
        title: '移除标记',
        content: `确定移除「${tagLabelOf(tag)}」？`,
        confirmText: '移除',
        cancelText: '取消',
        onConfirm: () => applySummaryRemove(tag)
      });
      return;
    }
    applySummaryRemove(tag);
  };

  const togglePreset = (tag: string) => {
    const selected = draft.includes(tag);
    if (selected) {
      setDraft(prev => prev.filter(item => item !== tag));
      return;
    }
    setDraft(prev => [...prev, tag]);
  };

  const removeDraftTag = (tag: string) => {
    setDraft(prev => prev.filter(item => item !== tag));
  };

  const removePendingCustom = (groupKey: string, name: string) => {
    setPendingCustom(prev =>
      prev.filter(item => item.groupKey !== groupKey || item.name !== name)
    );
  };

  const addCustom = () => {
    const name = customInput.trim();
    if (!name) {
      setCustomHint('请输入标签名称');
      return;
    }
    if (name.length > maxCustomLength) {
      setCustomHint(`标签不超过 ${maxCustomLength} 字`);
      return;
    }
    const group = addableGroups.find(item => item.key === activeCustomKey) || addableGroups[0];
    if (!group) {
      setCustomHint('请先配置可新增的分类');
      return;
    }
    const existedPending = pendingCustom.some(
      item => item.name === name && item.groupKey === group.key
    );
    if (existedPending) {
      setCustomHint('该标签已在待选中');
      return;
    }
    const normGroup = normalizedGroups.find(entry => entry.key === group.key);
    const existedInGroup = normGroup?.items.some(
      item => item.label === name || item.key === name
    );
    if (existedInGroup || draft.includes(name)) {
      setCustomHint('该标签已在待选中');
      return;
    }
    const pickedColor =
      customPickColor || resolveCustomDefaultColor(group.key, groups, primaryColor, colorPalette);

    setPendingCustom(prev => [
      ...prev,
      { groupKey: group.key, name, color: pickedColor || undefined }
    ]);
    setCustomInput('');
    setCustomHint('');
  };

  const confirm = async () => {
    const next = [...new Set([...draft, ...pendingCustom.map(item => item.name)])];
    const detail: AhMobileSourceMarkConfirmDetail = {
      customs: pendingCustom.map(item => ({
        name: item.name,
        tone: groupTitle(item.groupKey),
        color: item.color
      }))
    };
    const ok = await persistValue(next, detail);
    if (!ok) {
      return;
    }
    setPendingCustom([]);
    setOpen(false);
    setSearch('');
  };

  const filteredGroups = useMemo(() => {
    if (!showSearch) {
      return normalizedGroups;
    }
    const keyword = search.trim().toLowerCase();
    if (!keyword) {
      return normalizedGroups;
    }
    return normalizedGroups
      .map(group => ({
        ...group,
        items: group.items.filter(
          item =>
            item.label.toLowerCase().includes(keyword) || item.key.toLowerCase().includes(keyword)
        )
      }))
      .filter(group => group.items.length > 0);
  }, [normalizedGroups, search, showSearch]);

  const selectedCount = draft.length + pendingCustom.length;

  const customFootnoteClass = customHint
    ? 'ah-source-mark__custom-footnote ah-source-mark__custom-footnote--warn'
    : 'ah-source-mark__custom-footnote';

  return (
    <div className="ah-source-mark" style={rootStyle}>
      <div
        role={disabled ? undefined : 'button'}
        tabIndex={disabled ? undefined : 0}
        data-testid="ah-source-mark-summary"
        className={summaryClass(disabled, saving)}
        onClick={disabled || saving ? undefined : openEditor}
        onKeyDown={
          disabled
            ? undefined
            : event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openEditor();
                }
              }
        }
      >
        <div className="ah-source-mark__summary-head">
          <span className="ah-source-mark__summary-title">{title}</span>
          {!disabled ? (
            <span className="ah-source-mark__summary-action">
              {value.length ? adjustButtonText : '去添加'}
              <RightOutline fontSize={12} />
            </span>
          ) : null}
        </div>
        <div className="ah-source-mark__summary-tags">
          {value.length ? (
            value.map(tag => {
              const accent = tagColorOf(tag);
              const tagPaint = summaryTagColorProp(accent, primaryColor);
              const summaryStyle = {
                ...tagAccentStyle(accent, primaryColor),
                ...tagPaint.style
              };
              return (
                <span
                  key={tag}
                  className="ah-source-mark__summary-tag"
                  style={summaryStyle}
                  data-testid={`ah-source-mark-summary-tag-${tag}`}
                  onClick={
                    disabled
                      ? undefined
                      : event => {
                          event.stopPropagation();
                        }
                  }
                >
                  <span className="ah-source-mark__tag-inner">
                    <span className="ah-source-mark__tag-inner-text">
                      {tagLabelOf(tag)}
                      {tagCategoryLabel(tag) ? (
                        <span className="ah-source-mark__summary-tag-cat">
                          {' '}
                          · {tagCategoryLabel(tag)}
                        </span>
                      ) : null}
                    </span>
                    {!disabled && !saving ? (
                      <CloseOutline
                        fontSize={12}
                        className="ah-source-mark__tag-close"
                        onClick={event => removeSummaryTag(tag, event)}
                      />
                    ) : null}
                  </span>
                </span>
              );
            })
          ) : (
            <span className="ah-source-mark__summary-empty">{emptyText}</span>
          )}
        </div>
      </div>
      {hint ? <p className="ah-source-mark__hint">{hint}</p> : null}
      <Popup
        visible={open}
        showCloseButton
        onClose={requestCloseEditor}
        onMaskClick={requestCloseEditor}
        bodyStyle={EDITOR_POPUP_BODY_STYLE}
      >
        <div className="ah-source-mark__popup-top">
          <div className="ah-source-mark__popup-title">{title}</div>
          {draft.length ? (
            <div className="ah-source-mark__selected-list" data-testid="ah-source-mark-selected-bar">
              {draft.map(tag => {
                const category = tagCategoryLabel(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className="ah-source-mark__draft-chip"
                    style={tagAccentStyle(tagColorOf(tag), primaryColor)}
                    data-testid={`ah-source-mark-draft-${tag}`}
                    onClick={() => removeDraftTag(tag)}
                  >
                    <span className="ah-source-mark__draft-chip-text">
                      {tagLabelOf(tag)}
                      {category ? ` · ${category}` : ''}
                    </span>
                    <CloseOutline fontSize={12} />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="ah-source-mark__selected-empty">点击下方标记添加</div>
          )}
        </div>
        <div className="ah-source-mark__scroll">
          {showSearch ? (
            <div className="ah-source-mark__search">
              <Input
                placeholder="搜索标记"
                value={search}
                clearable
                data-testid="ah-source-mark-search"
                onChange={setSearch}
              />
            </div>
          ) : null}
          <div className="ah-source-mark__section-title">选择标记</div>
          {filteredGroups.length === 0 ? (
            <p className="ah-source-mark__empty-match">没有匹配的标记</p>
          ) : (
            filteredGroups.map(group => (
              <div
                key={group.key}
                className="ah-source-mark__group"
                data-testid={`ah-source-mark-group-${group.key}`}
              >
                <div className="ah-source-mark__group-title">{group.title}</div>
                <div className="ah-source-mark__chips">
                  {group.items.map(item => {
                    const selected = draft.includes(item.key);
                    const chipClass = selected
                      ? 'ah-source-mark__chip ah-source-mark__chip--selected'
                      : 'ah-source-mark__chip';
                    const accent = item.color ?? group.tagColor ?? primaryColor;
                    const chipStyle = chipColorStyle(MOBILE_CHIP_BASE, accent, selected);
                    const badgeText = badges?.[item.key];
                    return (
                      <span key={item.key} className="ah-source-mark__chip-wrap">
                        <button
                          type="button"
                          className={chipClass}
                          style={accent ? chipStyle : undefined}
                          data-testid={`ah-source-mark-option-${group.key}-${item.key}`}
                          onClick={() => togglePreset(item.key)}
                        >
                          {item.label}
                        </button>
                        {badgeText ? (
                          <span className="ah-source-mark__chip-badge">{badgeText}</span>
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))
          )}
          {allowCustom && addableGroups.length > 0 ? (
            <div className="ah-source-mark__custom">
              <div className="ah-source-mark__custom-title">{customSectionTitle}</div>
              <div className="ah-source-mark__custom-panel">
                <Input
                  placeholder="输入新标签名称"
                  value={customInput}
                  maxLength={maxCustomLength}
                  clearable
                  data-testid="ah-source-mark-custom-input"
                  onChange={setCustomInput}
                  onEnterPress={addCustom}
                />
                {showCustomColorPicker ? (
                  <div
                    className="ah-source-mark__custom-color"
                    role="group"
                    aria-label="标签颜色"
                    data-testid="ah-source-mark-custom-colors"
                  >
                    <div className="ah-source-mark__color-palette">
                      {colorPalette.map(renderCustomColorDot)}
                    </div>
                  </div>
                ) : null}
                {addableGroups.length > 1 ? (
                  <div className="ah-source-mark__custom-category">
                    <Selector
                      columns={customCategoryColumns}
                      options={categorySelectorOptions}
                      value={activeCustomKey ? [activeCustomKey] : []}
                      data-testid="ah-source-mark-custom-cat"
                      onChange={selected => {
                        const groupKey = String(selected[0] ?? '');
                        if (!groupKey) {
                          return;
                        }
                        setCustomGroupKey(groupKey);
                        setCustomPickColor(
                          resolveCustomDefaultColor(groupKey, groups, primaryColor, colorPalette)
                        );
                      }}
                    />
                  </div>
                ) : addableGroups[0] ? (
                  <div className="ah-source-mark__custom-category-hint">
                    分类：{addableGroups[0].title}
                  </div>
                ) : null}
                <Button
                  color="primary"
                  fill="solid"
                  block
                  className="ah-source-mark__custom-add-btn"
                  data-testid="ah-source-mark-custom-add"
                  onClick={addCustom}
                >
                  添加
                </Button>
              </div>
              <p className={customFootnoteClass}>{customHint || customPendingHint}</p>
              {pendingCustom.length > 0 ? (
                <div className="ah-source-mark__pending" data-testid="ah-source-mark-pending">
                  {pendingCustom.map(item => (
                    <button
                      key={`${item.groupKey}-${item.name}`}
                      type="button"
                      className="ah-source-mark__draft-chip"
                      style={tagAccentStyle(item.color ?? primaryColor, primaryColor)}
                      data-testid={`ah-source-mark-pending-${item.groupKey}-${item.name}`}
                      onClick={() => removePendingCustom(item.groupKey, item.name)}
                    >
                      <span className="ah-source-mark__draft-chip-text">{item.name}</span>
                      <CloseOutline fontSize={12} className="ah-source-mark__tag-close" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="ah-source-mark__footer">
          <div className="ah-source-mark__footer-bar">
            <span className="ah-source-mark__footer-count" data-testid="ah-source-mark-count">
              已选 {selectedCount} 个标签
            </span>
            <div className="ah-source-mark__footer-actions">
              <Button
                fill="none"
                size="small"
                disabled={saving}
                data-testid="ah-source-mark-cancel"
                onClick={requestCloseEditor}
              >
                取消
              </Button>
              <Button
                color="primary"
                size="small"
                loading={saving}
                data-testid="ah-source-mark-confirm"
                onClick={() => void confirm()}
              >
                {confirmButtonText}
              </Button>
            </div>
          </div>
        </div>
      </Popup>
    </div>
  );
};

export default AhMobileSourceMark;
export type {
  AhMobileMarkGroup,
  AhMobileMarkTag,
  AhMobileSourceMarkConfirmDetail,
  AhMobileSourceMarkCustom,
  AhMobileSourceMarkProps
} from './types';
