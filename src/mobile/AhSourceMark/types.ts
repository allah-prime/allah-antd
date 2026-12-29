/**
 * 移动端 `AhMobileSourceMark` 类型定义。
 * 选中值为扁平 `string[]`；PC 为 `Record<分组 key, id[]>` + `AhMarkSourceProvider`。
 */

/** 静态选项：字符串即 label 兼 value；对象可拆分 value 与 hex 颜色 */
export type AhMobileMarkTag =
  | string
  | {
      label: string;
      value?: string;
      /** 对齐 PC `AhMarkOption.color` */
      color?: string;
    };

/** 静态分组配置 */
export type AhMobileMarkGroup = {
  key: string;
  title: string;
  tags: AhMobileMarkTag[];
  /** 组内标签未单独指定 color 时的默认色 */
  tagColor?: string;
  /**
   * 是否允许在本分类下新增自定义标签，默认 `true`。
   * 对齐 PC 仅 `assist_tag` + `allowAdd: true` 时可新增的语义。
   */
  allowAdd?: boolean;
};

/** 一次确认中新增的自定义标签明细（`tone` 为分类展示名） */
export type AhMobileSourceMarkCustom = {
  name: string;
  tone: string;
  color?: string;
};

export type AhMobileSourceMarkConfirmDetail = {
  customs: AhMobileSourceMarkCustom[];
};

export type AhMobileSourceMarkProps = {
  /** 分组及静态选项，必填 */
  groups: AhMobileMarkGroup[];
  /** 当前已选标签 value 列表 */
  value: string[];
  /** 摘要删除或弹窗确认成功后更新 */
  onChange: (tags: string[]) => void;
  /**
   * 弹窗点「确认添加」、或开启 `confirmOnSummaryRemove` 时摘要删除。
   * 业务在此持久化；`detail.customs` 为本次新增的自定义项。
   */
  onConfirm?: (tags: string[], detail?: AhMobileSourceMarkConfirmDetail) => void | Promise<void>;
  /** 摘要删除是否走 `onConfirm`；无 `onConfirm` 时仅 `onChange`，默认 `true` */
  confirmOnSummaryRemove?: boolean;
  disabled?: boolean;
  /** 摘要卡片下方说明文案 */
  hint?: string;
  /** 摘要标题与底弹标题 */
  title?: string;
  adjustButtonText?: string;
  emptyText?: string;
  /** 是否展示自定义区，默认 `true` */
  allowCustom?: boolean;
  customSectionTitle?: string;
  /** 自定义区底部提示，默认与 PC 一致 */
  customPendingHint?: string;
  maxCustomLength?: number;
  /** 底栏主按钮，默认「确认添加」 */
  confirmButtonText?: string;
  /** 选项 key → 角标文案，对齐 PC `badges` */
  badges?: Record<string, string>;
  /** 底弹内搜索预设项；PC 无此能力，默认 `false` */
  showSearch?: boolean;
  /** @deprecated 流式 Chip 多选，入参保留无效 */
  tagSelectorColumns?: number;
  /** 自定义区 `Selector` 分类芯片列数，默认 `3` */
  customCategoryColumns?: number;
  /** 未配置项级 color 时的回退主色 */
  primaryColor?: string;
  /**
   * 自定义标签色板；不传为内置 8 色。
   * `[]` 或 `allowCustomColor={false}` 时不展示色板。
   */
  customColorOptions?: string[];
  allowCustomColor?: boolean;
  /** 已落库标签颜色，用于摘要/弹内草稿回显 */
  tagColorMap?: Record<string, string>;
  /** 已落库自定义标签分类名，摘要展示「标签 · 分类」 */
  tagCategoryMap?: Record<string, string>;
  /** 摘要 × 删除前是否二次确认，默认 `true` */
  confirmBeforeSummaryRemove?: boolean;
};
