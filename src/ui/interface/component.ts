import React from 'react';
import type { SelectProps } from 'antd/lib/select';

export interface PasswordLoginFun {
  // 刷新验证码
  refreshVerCode: () => void;
}

export type IPasswordLoginProps = {
  /**
   * 输入框的样式
   */
  inputStyle: React.CSSProperties;
  /**
   * 获取验证码的回调
   */
  getVerCode?: () => Promise<string>;
  /**
   * 是否显示验证码
   */
  showVerCode?: boolean;
  /**
   * 自定义外壳样式
   */
  style?: React.CSSProperties;
  /**
   * 忘记密码的点击回调
   */
  forgotPassword?: () => void;
  /**
   * 记住密码的文字样式
   */
  spanStyle?: React.CSSProperties;
  /**
   * 密码框的ref
   */
  pwdRef?: React.MutableRefObject<PasswordLoginFun | undefined>;
  /**
   * 记住密码的提示
   */
  rememberPwdTip?: string;
  children?: React.ReactNode;
  /**
   * 用户名占位
   */
  usernamePlaceholder?: string;
};

export type SelectSearchValue = string | number;

export interface ISelectOptionTag {
  text: React.ReactNode;
  color?: string;
}

export type SelectOptionField<T, R = React.ReactNode> = keyof T | ((row: T) => R);

/**
 * 声明式复杂下拉项配置：
 * 传入 records + optionConfig 即可免写 optionRender JSX，自动生成 SelectOptionItem、精简回显与多字段搜索文本。
 */
export interface ISelectOptionConfig<
  T = Record<string, any>,
  V extends SelectSearchValue = SelectSearchValue
> {
  /** 从原始记录取 value（字段名或函数） */
  value?: keyof T | ((row: T) => V);
  /** 主标题（字段名或函数） */
  title: SelectOptionField<T>;
  /** 可选等宽编码前缀 */
  code?: SelectOptionField<T>;
  /** 主标题旁的标签（返回 { text, color } 时自动渲染为 Tag） */
  tag?: (row: T) => React.ReactNode | ISelectOptionTag | undefined | false | null;
  /** 右侧对齐辅助信息（返回 { text, color } 时自动渲染为 Tag） */
  extra?:
    | keyof T
    | ((row: T) => React.ReactNode | ISelectOptionTag | undefined | false | null);
  /** 第二行次级说明 */
  description?: SelectOptionField<T>;
  /** 选中后在输入框内回显的简洁内容（默认取 title） */
  selectedLabel?: SelectOptionField<T>;
  /** 是否禁用 */
  disabled?: keyof T | ((row: T) => boolean);
  /** 本地搜索参与匹配的字段列表或拼接函数 */
  searchFields?: (keyof T)[] | ((row: T) => string);
}

export interface ISelectSearchOption<
  V extends SelectSearchValue = string,
  Data = Record<string, any>
> {
  label: React.ReactNode;
  value: V;
  key?: React.Key;
  disabled?: boolean;
  /** 选中后在输入框内回显的简洁内容（未传 labelRender 时优先展示） */
  selectedLabel?: React.ReactNode;
  /** 本地搜索时的额外可匹配文本（如编码、电话、规格、条码等） */
  searchText?: string;
  /** 兼容 IOptions7 的附加搜索文本与描述 */
  text?: string;
  description?: React.ReactNode;
  /** 挂载完整业务对象，供 optionRender / labelRender / onChange 使用 */
  data?: Data;
  [extra: string]: any;
}

export interface ISelectSearchProps<
  V extends SelectSearchValue = string,
  T extends ISelectSearchOption<V, any> = ISelectSearchOption<V, any>,
  RecordType = any
> {
  /**
   * 事件变化的回调
   * @param value 值，单选是 V | undefined，多选是 V[]
   */
  onChange?: (value: V | V[] | undefined, option?: T | T[]) => void;
  /**
   * 选项；异步模式下可作为首次加载前的兜底选项
   */
  options?: T[];
  /**
   * 原始业务数据列表：与 optionConfig 搭配使用，免手动 map 成 options
   */
  records?: RecordType[];
  /**
   * 声明式选项渲染与字段映射配置（支持搭配 records 或 options[].data 使用）
   */
  optionConfig?: ISelectOptionConfig<RecordType, V>;
  /**
   * 异步获取选项的方法，传入后进入异步模式：面板内搜索框输入时防抖调用，挂载及 refreshDepend 变化时以空关键字自动请求一次
   * @param search 搜索关键字
   */
  fetchOptions?: (search: string) => Promise<T[]>;
  /**
   * 异步搜索的防抖毫秒数，默认 800
   */
  debounceTimeout?: number;
  /**
   * 依赖刷新的字段，变化时以空关键字重新请求
   */
  refreshDepend?: any[];
  /**
   * 异步模式下根据 value 反查选项（用于默认值回显 label）：当前列表解析不了 value 时自动调用，返回的选项会合并进列表
   * @param value 解析不了的 value 数组
   */
  fetchByValue?: (value: V[]) => Promise<T[]>;
  /**
   * 自定义下拉项渲染（基于 antd v6 Select optionRender，保留虚拟滚动与键盘交互）
   */
  optionRender?: (option: T, info: { index: number }) => React.ReactNode;
  /**
   * 自定义已选项在输入框中的回显渲染（默认优先展示 option.selectedLabel ?? option.label）
   */
  labelRender?: (
    option: T | undefined,
    raw: { label: React.ReactNode; value: V }
  ) => React.ReactNode;
  /**
   * 自定义本地搜索过滤函数；未传时默认匹配 label / selectedLabel / searchText / text / description / value
   */
  filterOption?: (keyword: string, option: T) => boolean;
  /**
   * 自定义 item 渲染
   * @deprecated 请改用 optionRender；保留以向后兼容
   */
  itemRender?: (item: T, index: number) => React.ReactNode;
  /**
   * 是否显示面板顶部搜索栏：'auto'（默认）时异步模式常显，本地模式选项数超过 searchThreshold 时显示
   */
  showSearchBar?: boolean | 'auto';
  /**
   * showSearchBar='auto' 时的本地选项数量阈值，默认 6
   */
  searchThreshold?: number;
  /**
   * 面板顶部搜索框占位文案
   */
  searchPlaceholder?: string;
  /**
   * 添加事件，如果传递了这个方法的话，就会显示新增的按钮
   */
  addItem?: () => void;
  /**
   * 新增按钮文案，默认「创建新的选项」
   */
  addItemText?: React.ReactNode;
  /** 在已有弹层中使用列表和搜索框，保留宿主自己的触发方式。 */
  renderPanel?: (panel: {
    options: T[];
    searchInput: React.ReactNode;
    keyword: string;
  }) => React.ReactNode;
  /**
   * 透传给底层 antd Select 的扩展属性
   */
  selectProps?: SelectProps;
  /**
   * 提示信息
   */
  placeholder?: string;
  /**
   * 受控值
   */
  value?: V | V[];
  /**
   * 选择模式 multiple / tags
   */
  mode?: 'multiple' | 'tags';
  /** 允许清空 */
  allowClear?: SelectProps['allowClear'];
  /** 禁用 */
  disabled?: boolean;
  /** 尺寸 */
  size?: SelectProps['size'];
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 下拉面板与选择器同宽设置（传 false 或像素值可避免窄框截断复杂选项） */
  popupMatchSelectWidth?: boolean | number;
  'data-testid'?: string;
  'aria-label'?: string;
}
