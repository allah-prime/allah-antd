---
title: AhSourceMark
group:
  title: 数据录入
  order: 3
nav:
  title: PC 组件
  path: /ui
---

# AhSourceMark 来源标记

按分组拉选项，用 Ant Design 的可选标签渲染。适合企业、店铺、政策法规等「从一组已有项里点选」的标记，不包含主体卡片，也不负责落库。

静态选项的移动端版本见 [移动端 AhMobileSourceMark](/mobiles/ah-source-mark)：交互与本文档「选中 / 自定义待选 / 色板 / 确认」一致，仅 UI 为摘要+底弹，数据由 `groups.tags` 注入而非 Provider。

使用分两步：

1. 用 `AhMarkSourceProvider` 注册查询函数。同一套查询可以包在页面外，多个标记面板共用。
2. 每个面板传 `groups`。组件按分组的 `source` 自己调用对应函数，把结果渲染成标签。

## 数据源怎么选

按数据会不会被用户随时新增来选，不按业务名选。

| source | 什么时候用 | `key` 默认当成 | 可覆盖的查询字段 | 能否新增 |
| --- | --- | --- | --- | --- |
| `assist_tag` | 用户可以随时加的活数据，标签表本身带分类 | `sourceTypes: [key]` | `sourceTypes`、`classify` | 仅 `allowAdd: true` |
| `sys_category_tree` | 运营维护的固定层级，标记时不能随手造节点 | `parentId: key`，只取该层子节点 | `parentId`、`useTo` | 否 |
| `sys_dic` | 几乎不变的枚举 | `groupKey: key` | `groupKey` | 否 |

`key` 同时是这一组在 `value` 里的字段名。同一面板里各组的 `key` 不要重复。

某一组的 `source` 没有在 Provider 里注册时，该组显示「未注册数据源」，不会显示成空列表。查询抛错时显示「加载失败」。

## 接入

Provider 放在会用到标记面板的外层。三个查询和一个新增函数按下面的字段收口，返回 `{ value, label, color? }`。`color` 为 hex 时选中态按该色高亮。

```ts | pure
import { AhMarkSourceProvider, AhSourceMark } from '@allahjs/antd';

const sources = {
  assist_tag: async (query) => {
    const list = await tagService.list({
      sourceTypes: query.sourceTypes,
      classify: query.classify
    });
    return list.map(item => ({
      value: String(item.value),
      label: String(item.label)
    }));
  },
  sys_category_tree: async (query) => {
    const nodes = await dictService.categoryTree({
      parentId: query.parentId,
      useTo: query.useTo
    });
    return (nodes || []).map(node => ({
      value: String(node.key ?? node.id),
      label: String(node.title ?? '')
    }));
  },
  sys_dic: async (query) => {
    const list = await dictService.options(query.groupKey);
    return list.map(item => ({
      value: String(item.value),
      label: String(item.label)
    }));
  },
  addTag: async (query, name, color) => {
    const id = await tagService.create({
      tagName: name,
      sourceTypes: query.sourceTypes,
      classify: query.classify || '',
      color
    });
    return { value: id, label: name, color };
  }
};

// <AhMarkSourceProvider value={sources}><AhSourceMark groups={groups} /></AhMarkSourceProvider>
```

## 属性

| 属性 | 说明 | 类型 | 默认 |
| --- | --- | --- | --- |
| groups | 分组配置，必填 | `AhMarkGroup[]` | - |
| value | 受控选中值。不传时组件自己记 | `Record<string, string[]>` | - |
| onChange | 点选、取消、确认后触发。第二个参数是选中项明细 | `(value, detail) => void` | - |
| onConfirm | 点击确认，待选标签创建完成之后触发 | `(value, detail) => void` | - |
| onCancel | 点击取消或关闭 | `() => void` | - |
| title | 面板标题。和 `onCancel` 都没有时不渲染标题栏 | `string` | - |
| badges | 选项 value 到角标文案 | `Record<string, string>` | - |
| size | 标签与底部按钮、自定义输入区尺寸 | `'middle' \| 'large'` | `middle` |
| width | 容器宽度 | `number \| string` | 随内容 |
| height | 容器高度。传入后选项区内部滚动 | `number \| string` | 随内容 |
| className | 根节点类名 | `string` | - |
| style | 根节点样式，会盖过同名的宽高 | `CSSProperties` | - |
| primaryColor | 选项无 `color` 时的选中高亮回退色 | `string` | - |
| customColorOptions | 自定义标签色板 | `string[]` | 内置 8 色 |
| allowCustomColor | 是否展示色板 | `boolean` | `true` |

## 代码演示

```tsx
import React, { useState } from 'react';
import AhSourceMark, { AhMarkSourceProvider, type AhMarkValue } from './';

const catalogs: Record<string, string[]> = {
  feature: ['科技型', '瞪羚', '上市'],
  risk: ['高风险', '中风险', '低风险']
};

export default () => {
  const [value, setValue] = useState<AhMarkValue>({ feature: ['瞪羚'] });

  return (
    <AhMarkSourceProvider
      value={{
        assist_tag: async (query) =>
          (catalogs[query.key] || []).map((name, index) => ({
            value: name,
            label: name,
            color: ['#1677ff', '#52c41a', '#722ed1'][index % 3]
          })),
        addTag: async (_query, name, color) => ({ value: name, label: name, color }),
        sys_dic: async () => [
          { value: '1', label: '有效' },
          { value: '0', label: '无效' }
        ]
      }}
    >
      <AhSourceMark
        title="添加标签"
        width={480}
        height={420}
        badges={{ 瞪羚: 'AI' }}
        groups={[
          { key: 'feature', title: '特征', source: 'assist_tag', allowAdd: true },
          { key: 'risk', title: '风险', source: 'assist_tag', allowAdd: true },
          { key: 'status', title: '状态', source: 'sys_dic' }
        ]}
        value={value}
        onChange={setValue}
      />
    </AhMarkSourceProvider>
  );
};
```
