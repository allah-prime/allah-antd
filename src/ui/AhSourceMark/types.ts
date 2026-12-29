import type { CSSProperties } from 'react';

export type AhMarkSource = 'assist_tag' | 'sys_category_tree' | 'sys_dic';

export type AhMarkOption = {
  value: string;
  label: string;
  color?: string;
};

type AhMarkGroupBase = {
  /** 分组 id，同时作为该数据源的默认查询主键 */
  key: string;
  title: string;
  /** 该组自定义新增标签的默认色（选项未带 color 时也可作展示回退） */
  tagColor?: string;
};

/** 标签表。未传 sourceTypes 时用 [key] 查询 */
export type AhAssistTagGroup = AhMarkGroupBase & {
  source: 'assist_tag';
  sourceTypes?: string[];
  classify?: string;
  /** 仅标签源可当场新增 */
  allowAdd?: boolean;
};

/** 分类树。未传 parentId 时用 key 作为父节点，只铺该层子节点 */
export type AhCategoryTreeGroup = AhMarkGroupBase & {
  source: 'sys_category_tree';
  parentId?: string;
  useTo?: number;
};

/** 字典。未传 groupKey 时用 key */
export type AhDicGroup = AhMarkGroupBase & {
  source: 'sys_dic';
  groupKey?: string;
};

export type AhMarkGroup = AhAssistTagGroup | AhCategoryTreeGroup | AhDicGroup;

export type AhAssistTagQuery = {
  key: string;
  sourceTypes: string[];
  classify?: string;
};

export type AhCategoryTreeQuery = {
  key: string;
  parentId: string;
  useTo?: number;
};

export type AhDicQuery = {
  key: string;
  groupKey: string;
};

export type AhSourceMarkSize = 'middle' | 'large';

export type AhMarkValue = Record<string, string[]>;

export type AhMarkChangeDetail = {
  /** 每个分组当前选中的选项明细 */
  options: Record<string, AhMarkOption[]>;
};

/**
 * 由业务在应用启动时注册。组件按 source 调用，不直接依赖具体请求库。
 */
export type AhMarkSourceContextValue = {
  assist_tag?: (query: AhAssistTagQuery) => Promise<AhMarkOption[]>;
  sys_category_tree?: (query: AhCategoryTreeQuery) => Promise<AhMarkOption[]>;
  sys_dic?: (query: AhDicQuery) => Promise<AhMarkOption[]>;
  /** 新增特征标签，返回新选项或新 id；第三参数为选中的颜色 */
  addTag?: (query: AhAssistTagQuery, name: string, color?: string) => Promise<AhMarkOption | string>;
};

export type AhSourceMarkProps = {
  groups: AhMarkGroup[];
  value?: AhMarkValue;
  onChange?: (value: AhMarkValue, detail: AhMarkChangeDetail) => void;
  /** 确认时回传最终选中项。待选新标签会先走 addTag，再进入这份结果 */
  onConfirm?: (value: AhMarkValue, detail: AhMarkChangeDetail) => void;
  /** 取消或关闭。组件不写库 */
  onCancel?: () => void;
  /** 面板标题 */
  title?: string;
  /** 选项 value → 角标文案，例如系统打标传 AI */
  badges?: Record<string, string>;
  /** 标签与自定义区的控件尺寸，默认 middle（胶囊圆角） */
  size?: AhSourceMarkSize;
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  className?: string;
  style?: CSSProperties;
  /** 未单独配置颜色的选中态回退色 */
  primaryColor?: string;
  /** 自定义标签色板；不传为内置 8 色；`[]` 或 `allowCustomColor={false}` 不展示选色 */
  customColorOptions?: string[];
  allowCustomColor?: boolean;
};
