import type {
  AhAssistTagGroup,
  AhAssistTagQuery,
  AhCategoryTreeQuery,
  AhDicQuery,
  AhMarkChangeDetail,
  AhMarkGroup,
  AhMarkOption,
  AhMarkSourceContextValue,
  AhMarkValue
} from './types';

export function resolveAssist(group: AhAssistTagGroup): AhAssistTagQuery {
  const sourceTypes =
    group.sourceTypes && group.sourceTypes.length > 0 ? group.sourceTypes : [group.key];
  return {
    key: group.key,
    sourceTypes,
    classify: group.classify
  };
}

export function resolveTree(
  group: Extract<AhMarkGroup, { source: 'sys_category_tree' }>
): AhCategoryTreeQuery {
  return {
    key: group.key,
    parentId: group.parentId || group.key,
    useTo: group.useTo
  };
}

export function resolveDic(group: Extract<AhMarkGroup, { source: 'sys_dic' }>): AhDicQuery {
  return {
    key: group.key,
    groupKey: group.groupKey || group.key
  };
}

export function requestOptions(group: AhMarkGroup, currentSources: AhMarkSourceContextValue) {
  if (group.source === 'assist_tag') {
    const loader = currentSources.assist_tag;
    return loader ? loader(resolveAssist(group)) : undefined;
  }
  if (group.source === 'sys_category_tree') {
    const loader = currentSources.sys_category_tree;
    return loader ? loader(resolveTree(group)) : undefined;
  }
  const loader = currentSources.sys_dic;
  return loader ? loader(resolveDic(group)) : undefined;
}

export function groupQueryKey(group: AhMarkGroup) {
  if (group.source === 'assist_tag') {
    const query = resolveAssist(group);
    return `assist_tag|${group.key}|${query.sourceTypes.join(',')}|${query.classify ?? ''}`;
  }
  if (group.source === 'sys_category_tree') {
    const query = resolveTree(group);
    return `sys_category_tree|${group.key}|${query.parentId}|${query.useTo ?? ''}`;
  }
  const query = resolveDic(group);
  return `sys_dic|${group.key}|${query.groupKey}`;
}

export function normalizeOptions(list: AhMarkOption[]) {
  return list
    .filter(item => item && item.value !== undefined && item.value !== null && item.label)
    .map(item => ({
      value: String(item.value),
      label: String(item.label),
      color: item.color
    }));
}

export function buildDetail(
  value: AhMarkValue,
  optionMap: Record<string, AhMarkOption[]>
): AhMarkChangeDetail {
  const options: Record<string, AhMarkOption[]> = {};
  Object.keys(value).forEach(groupKey => {
    const ids = value[groupKey] || [];
    const pool = optionMap[groupKey] || [];
    options[groupKey] = ids.map(id => {
      const found = pool.find(item => item.value === id);
      return found ?? { value: id, label: id };
    });
  });
  return { options };
}
