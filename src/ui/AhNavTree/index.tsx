import { Dropdown, Input, Tree } from 'antd';
import type { DataNode } from 'antd/es/tree';
import React, { useMemo, useState } from 'react';
import './index.less';

export interface IAhNavTreeItem {
  key: string;
  title: string;
  group?: string;
  children?: IAhNavTreeItem[];
}

export interface IAhNavTreeMenuItem {
  key: string;
  label: string;
}

export interface IAhNavTreeProps {
  items: IAhNavTreeItem[];
  selectedKey?: string;
  onSelect?: (key: string) => void;
  searchPlaceholder?: string;
  menuItems?: IAhNavTreeMenuItem[];
  onMenuClick?: (action: string, itemKey: string) => void;
}

const UNGROUPED = '';

const filterItems = (items: IAhNavTreeItem[], keyword: string): IAhNavTreeItem[] => {
  const text = keyword.trim().toLowerCase();
  if (!text) {
    return items;
  }
  const next: IAhNavTreeItem[] = [];
  items.forEach(item => {
    const children = item.children ? filterItems(item.children, text) : undefined;
    const selfMatch = item.title.toLowerCase().includes(text);
    if (selfMatch || (children && children.length > 0)) {
      next.push({ ...item, children });
    }
  });
  return next;
};

const toNodes = (
  items: IAhNavTreeItem[],
  menuItems: IAhNavTreeMenuItem[] | undefined,
  onMenuClick: IAhNavTreeProps['onMenuClick']
): DataNode[] => {
  return items.map(item => {
    const title = (
      <Dropdown
        trigger={['contextMenu']}
        menu={{
          items: (menuItems || []).map(menu => ({ key: menu.key, label: menu.label })),
          onClick: ({ key }) => onMenuClick?.(String(key), item.key)
        }}
      >
        <span className="ah-nav-tree-title">{item.title}</span>
      </Dropdown>
    );
    return {
      key: item.key,
      title,
      children: item.children ? toNodes(item.children, menuItems, onMenuClick) : undefined
    };
  });
};

const AhNavTree = ({
  items,
  selectedKey,
  onSelect,
  searchPlaceholder,
  menuItems,
  onMenuClick
}: IAhNavTreeProps) => {
  const [keyword, setKeyword] = useState('');
  const filtered = useMemo(() => filterItems(items, keyword), [items, keyword]);
  const groups = useMemo(() => {
    const map = new Map<string, IAhNavTreeItem[]>();
    filtered.forEach(item => {
      const name = item.group || UNGROUPED;
      const list = map.get(name) || [];
      list.push(item);
      map.set(name, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="ah-nav-tree">
      <Input.Search
        allowClear
        value={keyword}
        placeholder={searchPlaceholder || '搜索'}
        onChange={event => setKeyword(event.target.value)}
      />
      {groups.map(([name, groupItems]) => (
        <section key={name || 'default'} className="ah-nav-tree-group">
          {name && <h3 className="ah-nav-tree-group-title">{name}</h3>}
          <Tree
            blockNode
            selectedKeys={selectedKey ? [selectedKey] : []}
            treeData={toNodes(groupItems, menuItems, onMenuClick)}
            onSelect={keys => {
              const key = keys[0];
              if (key !== undefined && key !== null) {
                onSelect?.(String(key));
              }
            }}
          />
        </section>
      ))}
    </div>
  );
};

export default AhNavTree;
