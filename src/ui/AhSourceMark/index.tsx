import { CloseOutlined } from '@ant-design/icons';
import {
  Badge,
  Button,
  ConfigProvider,
  Flex,
  Input,
  Popover,
  Select,
  Space,
  Spin,
  Tag,
  Typography
} from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAhMarkSource } from './context';
import {
  chipColorStyle,
  colorDotActiveStyle,
  colorDotStyle,
  DEFAULT_CUSTOM_COLOR_OPTIONS,
  resolveCustomDefaultColor,
  withAlpha
} from './colorUtils';
import { tagChipStyle, tagTheme } from './tagChip';
import type {
  AhAssistTagGroup,
  AhMarkGroup,
  AhMarkOption,
  AhMarkValue,
  AhSourceMarkProps
} from './types';
import {
  buildDetail,
  groupQueryKey,
  normalizeOptions,
  requestOptions,
  resolveAssist
} from './utils';

const { CheckableTag } = Tag;

type GroupView = {
  status: 'loading' | 'ready' | 'error';
  options: AhMarkOption[];
  message?: string;
};

type PendingTag = {
  groupKey: string;
  name: string;
  color?: string;
};

/** 底部「已选 n 个」：各分组选中数 + 自定义待选数 */
function countSelected(groups: AhMarkGroup[], selected: AhMarkValue, pendingCount: number) {
  let total = pendingCount;
  groups.forEach(group => {
    const ids = selected[group.key];
    if (ids) {
      total += ids.length;
    }
  });
  return total;
}

/**
 * PC 来源标记面板：Provider 拉取分组选项，多选 + 自定义待选 + 确认时 `addTag`。
 * 自定义区单行：名称、色点 Popover、分类、`添加`。
 */
const AhSourceMark: React.FC<AhSourceMarkProps> = ({
  groups,
  value,
  onChange,
  onConfirm,
  onCancel,
  title,
  badges,
  size = 'middle',
  width,
  height,
  className,
  style,
  primaryColor,
  customColorOptions,
  allowCustomColor = true
}) => {
  const controlSize = size === 'large' ? 'large' : 'middle';
  const badgeSize = size === 'large' ? 'default' : 'small';
  const chipStyle = useMemo(() => tagChipStyle(size), [size]);
  const sources = useAhMarkSource();
  const sourcesRef = useRef(sources);
  sourcesRef.current = sources;
  const groupsRef = useRef(groups);
  groupsRef.current = groups;

  const [views, setViews] = useState<Record<string, GroupView>>({});
  const [innerValue, setInnerValue] = useState<AhMarkValue>({});
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<PendingTag[]>([]);
  const [customHint, setCustomHint] = useState('');
  const [customGroupKey, setCustomGroupKey] = useState('');
  const [customPickColor, setCustomPickColor] = useState('');
  const [colorPopoverOpen, setColorPopoverOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const colorPalette = useMemo(() => {
    if (customColorOptions !== undefined) {
      return customColorOptions;
    }
    return DEFAULT_CUSTOM_COLOR_OPTIONS;
  }, [customColorOptions]);

  const showCustomColorPicker = allowCustomColor && colorPalette.length > 0;

  const selected = value !== undefined ? value : innerValue;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  const groupsToken = useMemo(() => groups.map(groupQueryKey).join('||'), [groups]);
  const sourceReady = sources !== null;

  useEffect(() => {
    let alive = true;
    const list = groupsRef.current;

    const setGroupView = (groupKey: string, view: GroupView) => {
      if (!alive) {
        return;
      }
      setViews(prev => ({ ...prev, [groupKey]: view }));
    };

    const loadingViews: Record<string, GroupView> = {};
    list.forEach(group => {
      loadingViews[group.key] = { status: 'loading', options: [] };
    });
    setViews(loadingViews);

    list.forEach(group => {
      const currentSources = sourcesRef.current;
      if (!currentSources) {
        setGroupView(group.key, { status: 'error', options: [], message: '未注册数据源' });
        return;
      }
      const request = requestOptions(group, currentSources);
      if (!request) {
        setGroupView(group.key, { status: 'error', options: [], message: '未注册数据源' });
        return;
      }

      request
        .then(options => {
          if (!Array.isArray(options)) {
            setGroupView(group.key, { status: 'error', options: [], message: '加载失败' });
            return;
          }
          setGroupView(group.key, { status: 'ready', options: normalizeOptions(options) });
        })
        .catch(() => {
          setGroupView(group.key, { status: 'error', options: [], message: '加载失败' });
        });
    });

    return () => {
      alive = false;
    };
  }, [groupsToken, sourceReady]);

  const optionMap = useMemo(() => {
    const map: Record<string, AhMarkOption[]> = {};
    Object.keys(views).forEach(key => {
      map[key] = views[key]?.options || [];
    });
    return map;
  }, [views]);

  const emit = (next: AhMarkValue, nextOptionMap: Record<string, AhMarkOption[]>) => {
    selectedRef.current = next;
    if (value === undefined) {
      setInnerValue(next);
    }
    onChange?.(next, buildDetail(next, nextOptionMap));
  };

  const toggle = (groupKey: string, optionValue: string) => {
    const current = selectedRef.current[groupKey] || [];
    const exists = current.includes(optionValue);
    const nextIds = exists ? current.filter(id => id !== optionValue) : current.concat(optionValue);
    emit({ ...selectedRef.current, [groupKey]: nextIds }, optionMap);
  };

  const addableGroups = groups.filter(
    (group): group is AhAssistTagGroup => group.source === 'assist_tag' && group.allowAdd === true
  );
  const activeCustomKey = customGroupKey || addableGroups[0]?.key || '';

  useEffect(() => {
    if (!activeCustomKey) {
      return;
    }
    setCustomPickColor(resolveCustomDefaultColor(activeCustomKey, groups, primaryColor, colorPalette));
  }, [activeCustomKey, groups, primaryColor, colorPalette]);

  const stagePending = () => {
    const name = draft.trim();
    if (!name) {
      setCustomHint('请输入新标签名称');
      return;
    }
    const group = addableGroups.find(item => item.key === activeCustomKey) || addableGroups[0];
    if (!group) {
      return;
    }
    const existed = (views[group.key]?.options || []).some(item => item.label === name);
    const alreadyPending = pending.some(item => item.name === name && item.groupKey === group.key);
    if (existed || alreadyPending) {
      setCustomHint('该标签已在待选中');
      return;
    }
    const pickedColor = showCustomColorPicker
      ? customPickColor ||
        resolveCustomDefaultColor(group.key, groups, primaryColor, colorPalette)
      : resolveCustomDefaultColor(group.key, groups, primaryColor, colorPalette);

    setPending(prev => prev.concat({ groupKey: group.key, name, color: pickedColor || undefined }));
    setDraft('');
    setCustomHint('');
  };

  const handleConfirm = async () => {
    if (confirming) {
      return;
    }
    const nextValue: AhMarkValue = { ...selectedRef.current };
    const nextMap: Record<string, AhMarkOption[]> = { ...optionMap };
    const nextViews = { ...views };
    setConfirming(true);
    try {
      for (const item of pending) {
        const group = addableGroups.find(entry => entry.key === item.groupKey);
        if (!group) {
          continue;
        }
        const addTag = sourcesRef.current?.addTag;
        let option: AhMarkOption | undefined;
        if (addTag) {
          const created = await addTag(resolveAssist(group), item.name, item.color);
          if (typeof created === 'string') {
            option = { value: created, label: item.name, color: item.color };
          } else {
            const normalized = normalizeOptions([created])[0];
            option = normalized
              ? { ...normalized, color: normalized.color ?? item.color }
              : undefined;
          }
        } else {
          option = { value: item.name, label: item.name, color: item.color };
        }
        if (!option) {
          setCustomHint('新增失败');
          return;
        }
        const ids = nextValue[item.groupKey] || [];
        if (!ids.includes(option.value)) {
          nextValue[item.groupKey] = ids.concat(option.value);
        }
        const options = (nextMap[item.groupKey] || []).concat(option);
        nextMap[item.groupKey] = options;
        nextViews[item.groupKey] = { status: 'ready', options };
      }
    } catch {
      setCustomHint('新增失败');
      return;
    } finally {
      setConfirming(false);
    }
    setViews(nextViews);
    setPending([]);
    emit(nextValue, nextMap);
    onConfirm?.(nextValue, buildDetail(nextValue, nextMap));
  };

  const showHeader = Boolean(title) || Boolean(onCancel);
  const selectedCount = countSelected(groups, selected, pending.length);

  return (
    <ConfigProvider theme={tagTheme(size)}>
      <Flex
        vertical
        gap={12}
        className={className}
        style={{ width, height, minHeight: 0, ...style }}
        data-testid="ah-source-mark"
      >
        {showHeader ? (
          <Flex align="center" justify="space-between">
            <Typography.Text strong>{title}</Typography.Text>
            {onCancel ? (
              <Button
                type="text"
                aria-label="关闭"
                icon={<CloseOutlined />}
                data-testid="ah-source-mark-close"
                onClick={onCancel}
              />
            ) : null}
          </Flex>
        ) : null}
        <Flex
          vertical
          gap={12}
          flex={height ? '1 1 auto' : undefined}
          style={height ? { minHeight: 0, overflow: 'auto' } : undefined}
        >
          {groups.map(group => {
            const view = views[group.key];
            const status = view?.status || 'loading';
            return (
              <Flex vertical gap={8} key={group.key} data-testid={`ah-source-mark-group-${group.key}`}>
                <Typography.Text strong>{group.title}</Typography.Text>
                {status === 'loading' ? <Spin size="small" /> : null}
                {status === 'error' ? (
                  <Typography.Text type="danger">{view?.message || '加载失败'}</Typography.Text>
                ) : null}
                {status === 'ready' && view && view.options.length === 0 ? (
                  <Typography.Text type="secondary">暂无选项</Typography.Text>
                ) : null}
                {status === 'ready' && view && view.options.length > 0 ? (
                  <Flex wrap gap={10}>
                    {view.options.map(option => {
                      const checked = (selected[group.key] || []).includes(option.value);
                      const badgeText = badges?.[option.value];
                      const tagStyle = chipColorStyle(
                        chipStyle,
                        option.color ?? group.tagColor ?? primaryColor,
                        checked
                      );
                      const tag = (
                        <CheckableTag
                          checked={checked}
                          style={tagStyle}
                          data-testid={`ah-source-mark-option-${group.key}-${option.value}`}
                          onChange={() => toggle(group.key, option.value)}
                        >
                          {option.label}
                        </CheckableTag>
                      );
                      if (!badgeText) {
                        return <span key={option.value}>{tag}</span>;
                      }
                      return (
                        <Badge key={option.value} count={badgeText} size={badgeSize} color="blue">
                          {tag}
                        </Badge>
                      );
                    })}
                  </Flex>
                ) : null}
              </Flex>
            );
          })}
          {addableGroups.length > 0 ? (
            <Flex vertical gap={8}>
              <Typography.Text strong>没有合适的？添加新标签</Typography.Text>
              <Space.Compact block>
                <Input
                  size={controlSize}
                  style={{ minWidth: 120 }}
                  value={draft}
                  maxLength={16}
                  placeholder="输入新标签名称"
                  data-testid="ah-source-mark-add-input"
                  onChange={event => setDraft(event.target.value)}
                  onPressEnter={stagePending}
                />
                {showCustomColorPicker ? (
                  <Popover
                    trigger="click"
                    open={colorPopoverOpen}
                    placement="bottom"
                    title="标签颜色"
                    onOpenChange={setColorPopoverOpen}
                    content={
                      <Flex wrap gap={10} data-testid="ah-source-mark-custom-colors">
                        {colorPalette.map(color => {
                          const active = customPickColor === color;
                          return (
                            <button
                              key={color}
                              type="button"
                              aria-label={`颜色 ${color}`}
                              data-testid={`ah-source-mark-custom-color-${color}`}
                              style={{
                                ...colorDotStyle,
                                backgroundColor: color,
                                ...(active ? colorDotActiveStyle : undefined)
                              }}
                              onClick={() => {
                                setCustomPickColor(color);
                                setColorPopoverOpen(false);
                              }}
                            />
                          );
                        })}
                      </Flex>
                    }
                  >
                    <Button
                      size={controlSize}
                      aria-label="标签颜色"
                      data-testid="ah-source-mark-custom-color-trigger"
                      icon={
                        <span
                          aria-hidden
                          style={{
                            ...colorDotStyle,
                            width: 20,
                            height: 20,
                            display: 'inline-block',
                            backgroundColor:
                              customPickColor ||
                              resolveCustomDefaultColor(
                                activeCustomKey,
                                groups,
                                primaryColor,
                                colorPalette
                              )
                          }}
                        />
                      }
                    />
                  </Popover>
                ) : null}
                <Select
                  size={controlSize}
                  style={{ width: 112 }}
                  aria-label="标签分类"
                  value={activeCustomKey}
                  data-testid="ah-source-mark-add-cat"
                  options={addableGroups.map(group => ({ value: group.key, label: group.title }))}
                  onChange={groupKey => setCustomGroupKey(groupKey)}
                />
                <Button
                  type="primary"
                  size={controlSize}
                  data-testid="ah-source-mark-add-submit"
                  onClick={stagePending}
                >
                  添加
                </Button>
              </Space.Compact>
              <Typography.Text type={customHint ? 'warning' : 'secondary'}>
                {customHint || '加入待选后，点底部确认添加写入。'}
              </Typography.Text>
              {pending.length > 0 ? (
                <Flex wrap gap={10}>
                  {pending.map(item => {
                    const pendingColor = item.color;
                    const pendingStyle = pendingColor
                      ? {
                          ...chipStyle,
                          borderRadius: 999,
                          borderColor: pendingColor,
                          color: pendingColor,
                          backgroundColor: withAlpha(pendingColor, 0.12)
                        }
                      : { ...chipStyle, borderRadius: 999 };
                    return (
                      <Tag
                        key={`${item.groupKey}-${item.name}`}
                        closable
                        style={pendingStyle}
                        data-testid={`ah-source-mark-pending-${item.groupKey}-${item.name}`}
                        onClose={event => {
                          event.preventDefault();
                          setPending(prev =>
                            prev.filter(
                              entry => entry.groupKey !== item.groupKey || entry.name !== item.name
                            )
                          );
                        }}
                      >
                        {item.name}
                      </Tag>
                    );
                  })}
                </Flex>
              ) : null}
            </Flex>
          ) : null}
        </Flex>
        <Flex align="center" justify="space-between">
          <Typography.Text type="secondary" data-testid="ah-source-mark-count">
            已选 {selectedCount} 个标签
          </Typography.Text>
          <Space>
            {onCancel ? (
              <Button size={controlSize} data-testid="ah-source-mark-cancel" onClick={onCancel}>
                取消
              </Button>
            ) : null}
            <Button
              type="primary"
              size={controlSize}
              loading={confirming}
              data-testid="ah-source-mark-confirm"
              onClick={handleConfirm}
            >
              确认添加
            </Button>
          </Space>
        </Flex>
      </Flex>
    </ConfigProvider>
  );
};

export default AhSourceMark;

export { AhMarkSourceProvider, useAhMarkSource } from './context';
export type { AhMarkSourceProviderProps } from './context';
export type {
  AhAssistTagGroup,
  AhAssistTagQuery,
  AhCategoryTreeGroup,
  AhCategoryTreeQuery,
  AhDicGroup,
  AhDicQuery,
  AhMarkChangeDetail,
  AhMarkGroup,
  AhMarkOption,
  AhMarkSource,
  AhMarkSourceContextValue,
  AhMarkValue,
  AhSourceMarkProps,
  AhSourceMarkSize
} from './types';
