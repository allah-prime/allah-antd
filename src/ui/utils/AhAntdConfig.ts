import type { ProRenderFieldPropsType } from '@ant-design/pro-components';
import type { TFileUploadConfig } from '../../types';
import { fileUpload2Usage, IBaseFilter, IFormColumns, ITablePage } from '@allahjs/utils';
import type { IAsyncTaskScheduleVo } from '@allahjs/utils';
import type { MessageInstance } from 'antd/es/message/interface';
import type { ModalStaticFunctions } from 'antd/es/modal/confirm';
import type { NotificationInstance } from 'antd/es/notification/interface';
import type { IAreaTableModalProps } from '../AreaTable/AreaTableModal';
import type { IAreaTableProps } from '../AreaTable/interface';
import { ITagItem } from '../interface/tag';
import { AH_UI_VERSION } from './packageVersion';

/**
 * 通用的请求
 */
type ICommRequestConfig = {
  // 定时任务
  asyncTaskSchedule?: (key: string) => Promise<IAsyncTaskScheduleVo>;
  // 根据组件集合查询标签
  selectTagsByIds?: (keys: string[]) => Promise<ITagItem[]>;
  // 标签列表请求
  tagReq?: (params: IBaseFilter) => Promise<ITablePage<ITagItem>>;
  // 新增标签
  tagAddReq?: (keyword: string, color?: string) => Promise<ITagItem>;
  // 获取表单组信息
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formGroupReq?: (formId?: string) => Promise<IFormColumns<any>[]>;
};

type TAreaRequestConfig = {
  /**
   * 异步地区树
   */
  asyncTreeData?: IAreaTableProps['asyncTreeData'];
  /**
   * 获取表格数据
   */
  getTableData?: IAreaTableProps['selectTableData'];
  /**
   * 获取全部数据
   */
  selectAllData?: IAreaTableProps['selectAllData'];
  /**
   * 获取默认数据 - 传递一个分号隔开的地区字符串
   */
  selectDefList?: IAreaTableModalProps['selectDefList'];
  /**
   * 地区类型的配置
   */
  disTypeOptReq?: IAreaTableModalProps['disTypeOptReq'];
};

type IOtherConfig = {
  // 自定义图表的位置
  iconPath?: string | string[];
};

/**
 * 表格全局行为。
 */
export type IAhTableConfig = {
  /**
   * 为 true 时，未单独指定表头列的筛选字段按 name 挂到同名列。
   * 与左侧筛选共用同一份 filterFields 和已选值。
   */
  headerFilter?: boolean;
  /**
   * AhPageContent 默认是否启用旧版折叠筛选栏（searchLayout === 'div' 时生效）。
   * 单页面显式传入 searchCollapsible 时以页面为准。
   */
  searchCollapsible?: boolean;
};

/**
 * 运行时字段映射配置：通过显式字段名适配不同后端或数据结构。
 */
export type IAhFieldMapConfig = {
  /** 文件唯一标识字段名，默认 'fileId' */
  fileId?: string;
  /** 数据库文件ID字段名，默认 'dbFileId' */
  dbFileId?: string;
  /** 拖拽项主键字段名，默认 'ahKey' */
  dndKey?: string;
  /** 动态表单联动规则字段名，默认 'ahRules' */
  formRules?: string;
};

/**
 * 运行时转换配置：通过回调函数完成历史或异构数据结构归一化。
 */
export type IAhTransformConfig = {
  /** 自定义提取表单列联动规则（返回非空数组时优先于 fieldMap.formRules） */
  resolveFormRules?: (column: Record<string, any>) => any[] | undefined;
  /** 表单列加载后的统一归一化转换函数 */
  transformFormColumns?: <T extends Record<string, any>>(columns: T[]) => T[];
  /** 文件对象归一化转换函数 */
  transformFileObj?: <T extends Record<string, any>>(file: T) => T;
};

export type IAhMoneyConfig = {
  /** 货币符号（如 '¥'），默认 false */
  symbol?: string | false;
  /** 货币代码（如 'CNY'） */
  currency?: string;
  /** 最少保留小数位，默认 2 */
  minDecimals?: number;
  /** 最多保留小数位 */
  maxDecimals?: number;
  /** 是否去掉小数末尾多余的 0，默认 true */
  trimTrailingZeros?: boolean;
  /** 是否启用千分位逗号，默认 true */
  thousandSeparator?: boolean;
  /** 空值展示文本，默认 '—' */
  emptyText?: string;
};

export type IAhNumberConfig = {
  /** 最少保留小数位，默认 0 */
  minDecimals?: number;
  /** 最多保留小数位 */
  maxDecimals?: number;
  /** 是否去掉小数末尾多余的 0，默认 true */
  trimTrailingZeros?: boolean;
  /** 是否启用千分位逗号，默认 true */
  thousandSeparator?: boolean;
  /** 空值展示文本，默认 '—' */
  emptyText?: string;
};

type TAhAntdConfig = {
  // 文件上传
  upload?: TFileUploadConfig;
  // 区域请求
  areaReq?: TAreaRequestConfig;
  // 通用的请求
  commReq?: ICommRequestConfig;
  // 其他配置
  other?: IOtherConfig;
  // 表格
  table?: IAhTableConfig;
  // 运行时字段映射
  fieldMap?: IAhFieldMapConfig;
  // 运行时转换回调
  transform?: IAhTransformConfig;
  // 金额默认显示配置
  money?: IAhMoneyConfig;
  // 数值默认显示配置
  number?: IAhNumberConfig;
  // 全局 ProTable / ProDescriptions 自定义 valueTypeMap
  valueTypeMap?: Record<string, ProRenderFieldPropsType>;
  /**
   * 缓存在win下的别名
   */
  winCacheKey?: string;
  /**
   * 是否调试
   */
  isDebug?: boolean;
};

declare global {
  //设置全局属性
  interface Window {
    AhAntdConfig: AhAntdConfig;
  }
}

const defWinCacheKey = 'AhAntdConfig';
const EMPTY_VALUE_TYPE_MAP: Record<string, ProRenderFieldPropsType> = {};

/**
 * 自有包的全局配置
 */
class AhAntdConfig {
  private static instance: AhAntdConfig;

  private static hasLoggedVersion = false;

  private static upload: TFileUploadConfig;

  private static areaReq: TAreaRequestConfig;

  private static commReq: ICommRequestConfig;

  private static other: IOtherConfig = {};

  private static table: IAhTableConfig = {};

  private static fieldMap: IAhFieldMapConfig = {};

  private static transform: IAhTransformConfig = {};

  private static money: IAhMoneyConfig = {};

  private static number: IAhNumberConfig = {};

  private static valueTypeMap: Record<string, ProRenderFieldPropsType> = EMPTY_VALUE_TYPE_MAP;

  private static winCacheKey: string;

  // 是否调试
  private static isDebug: boolean;

  // Antd实例
  private static messageInstance: MessageInstance;
  private static notificationInstance: NotificationInstance;
  private static modalInstance: Omit<ModalStaticFunctions, 'warn'>;

  constructor({
    upload = {
      usage: fileUpload2Usage.NORMAL
    },
    areaReq = {},
    commReq = {},
    other = {},
    table = {},
    fieldMap = {},
    transform = {},
    money = {},
    number = {},
    valueTypeMap = EMPTY_VALUE_TYPE_MAP,
    winCacheKey = defWinCacheKey,
    isDebug = false
  }: TAhAntdConfig) {
    // 如果window存在，并且window下有缓存，就取window下的缓存
    if (window) {
      const cache = (window as any)[winCacheKey];
      if (cache) {
        return cache;
      }
    }
    if (!AhAntdConfig.instance) {
      AhAntdConfig.upload = upload;
      AhAntdConfig.areaReq = areaReq;
      AhAntdConfig.commReq = commReq;
      AhAntdConfig.isDebug = isDebug;
      AhAntdConfig.other = other;
      AhAntdConfig.table = table;
      AhAntdConfig.fieldMap = fieldMap;
      AhAntdConfig.transform = transform;
      AhAntdConfig.money = money;
      AhAntdConfig.number = number;
      AhAntdConfig.valueTypeMap = valueTypeMap;
      AhAntdConfig.instance = this;
      AhAntdConfig.winCacheKey = winCacheKey;
      AhAntdConfig.printVersion();
    }
    if (window) {
      // @ts-ignore
      window[winCacheKey] = AhAntdConfig;
    }
    return AhAntdConfig.instance;
  }

  static init(props: TAhAntdConfig) {
    return new AhAntdConfig(props);
  }

  static getVersion(): string {
    return AH_UI_VERSION;
  }

  static printVersion(): void {
    if (AhAntdConfig.hasLoggedVersion) {
      return;
    }

    AhAntdConfig.hasLoggedVersion = true;
    console.info(`[AhAntd] version ${AH_UI_VERSION}`);
  }

  static getInstance() {
    this.getWinCacheKey();
    if (!this.instance) {
      return (this.instance = new AhAntdConfig({}));
    }
    return this.instance;
  }

  static getUploadConfig(): TFileUploadConfig {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].upload || {};
    }
    return AhAntdConfig.upload || {};
  }

  static getAreaReq() {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].areaReq || {};
    }
    return AhAntdConfig.areaReq || {};
  }

  static getCommReq(): ICommRequestConfig {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].commReq || {};
    }
    return AhAntdConfig.commReq;
  }

  static getOtherConfig(): IOtherConfig {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].other || {};
    }
    return AhAntdConfig.other;
  }

  /**
   * 读取表格全局配置。
   * @return 未初始化时为空对象，headerFilter 视为关闭。
   */
  static getTableConfig(): IAhTableConfig {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].table || {};
    }
    return AhAntdConfig.table || {};
  }

  /**
   * 读取运行时字段映射配置。
   */
  static getFieldMap(): IAhFieldMapConfig {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].fieldMap || {};
    }
    return AhAntdConfig.fieldMap || {};
  }

  /**
   * 读取运行时转换配置。
   */
  static getTransformConfig(): IAhTransformConfig {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].transform || {};
    }
    return AhAntdConfig.transform || {};
  }

  /**
   * 读取映射后的文件唯一标识（优先 fieldMap.fileId，默认回退 fileId）。
   */
  static getFileId(obj?: Record<string, any> | null): string | undefined {
    if (!obj) return undefined;
    const key = this.getFieldMap().fileId || 'fileId';
    return obj[key] ?? obj.fileId;
  }

  /**
   * 读取映射后的数据库文件ID（优先 fieldMap.dbFileId，依次回退 dbFileId / fileId）。
   */
  static getDbFileId(obj?: Record<string, any> | null): string | undefined {
    if (!obj) return undefined;
    const key = this.getFieldMap().dbFileId || 'dbFileId';
    return obj[key] ?? obj.dbFileId ?? obj.fileId;
  }

  /**
   * 读取映射后的拖拽项主键（优先 fieldMap.dndKey，默认回退 ahKey）。
   */
  static getDndKey(obj?: Record<string, any> | null): string | undefined {
    if (!obj) return undefined;
    const key = this.getFieldMap().dndKey || 'ahKey';
    return obj[key] ?? obj.ahKey;
  }

  /**
   * 读取映射/转换后的表单列联动规则：
   * 依次尝试 transform.resolveFormRules -> fieldMap.formRules -> ahRules，仅返回非空数组，否则返回 []。
   */
  static getFormRules(column?: Record<string, any> | null): any[] {
    if (!column) return [];
    const custom = this.getTransformConfig().resolveFormRules?.(column);
    if (Array.isArray(custom) && custom.length > 0) return custom;
    const key = this.getFieldMap().formRules || 'ahRules';
    const mapped = column[key];
    if (Array.isArray(mapped) && mapped.length > 0) return mapped;
    if (key !== 'ahRules' && Array.isArray(column.ahRules) && column.ahRules.length > 0) {
      return column.ahRules;
    }
    return [];
  }

  /**
   * 使用 transform.transformFormColumns 对表单列数组做归一化转换。
   */
  static transformFormColumns<T extends Record<string, any>>(columns: T[]): T[] {
    const fn = this.getTransformConfig().transformFormColumns;
    return fn ? fn(columns) : columns;
  }

  /**
   * 使用 transform.transformFileObj 对文件对象做归一化转换。
   */
  static transformFileObj<T extends Record<string, any>>(file: T): T {
    const fn = this.getTransformConfig().transformFileObj;
    return fn ? fn(file) : file;
  }

  /**
   * 读取金额默认展示配置。
   */
  static getMoneyConfig(): IAhMoneyConfig {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].money || {};
    }
    return AhAntdConfig.money || {};
  }

  /**
   * 读取数值默认展示配置。
   */
  static getNumberConfig(): IAhNumberConfig {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].number || {};
    }
    return AhAntdConfig.number || {};
  }

  /**
   * 读取全局自定义 valueTypeMap。
   */
  static getValueTypeMap(): Record<string, ProRenderFieldPropsType> {
    this.getWinCacheKey();
    // @ts-ignore
    if (window && window[this.winCacheKey]) {
      // @ts-ignore
      return window[this.winCacheKey].valueTypeMap || EMPTY_VALUE_TYPE_MAP;
    }
    return AhAntdConfig.valueTypeMap || EMPTY_VALUE_TYPE_MAP;
  }

  static getWinCacheKey(): string {
    if (!AhAntdConfig.winCacheKey) {
      AhAntdConfig.winCacheKey = defWinCacheKey;
    }
    return AhAntdConfig.winCacheKey;
  }

  static setWinCacheKey(key: string): void {
    AhAntdConfig.winCacheKey = key;
    if (typeof window !== 'undefined') {
      // @ts-ignore
      window[key] = AhAntdConfig.instance;
    }
  }

  /**
   * 是否调试
   */
  static getIsDebug(): boolean {
    return AhAntdConfig.isDebug;
  }

  /**
   * 设置是否调试
   * @param isDebug - 是否调试
   */
  static setIsDebug(isDebug: boolean): void {
    AhAntdConfig.isDebug = isDebug;
    if (typeof window !== 'undefined') {
      // @ts-ignore
      window[AhAntdConfig.winCacheKey].isDebug = isDebug;
    }
  }

  /**
   * 设置全局Message实例
   * @param messageInstance - Message实例
   */
  static setMessage(messageInstance: MessageInstance): void {
    AhAntdConfig.messageInstance = messageInstance;
  }

  /**
   * 获取全局Message实例
   * @returns Message实例
   */
  static getMessage(): MessageInstance {
    return AhAntdConfig.messageInstance;
  }

  /**
   * 设置全局Notification实例
   * @param notificationInstance - Notification实例
   */
  static setNotification(notificationInstance: NotificationInstance): void {
    AhAntdConfig.notificationInstance = notificationInstance;
  }

  /**
   * 获取全局Notification实例
   * @returns Notification实例
   */
  static getNotification(): NotificationInstance {
    return AhAntdConfig.notificationInstance;
  }

  /**
   * 设置全局Modal实例
   * @param modalInstance - Modal实例
   */
  static setModal(modalInstance: Omit<ModalStaticFunctions, 'warn'>) {
    AhAntdConfig.modalInstance = modalInstance;
  }

  /**
   * 获取全局Modal实例
   * @returns Modal实例
   */
  static getModal(): Omit<ModalStaticFunctions, 'warn'> {
    return AhAntdConfig.modalInstance;
  }

  /**
   * 显示消息
   * @param content - 消息内容
   */
  static message(content: string) {
    if (AhAntdConfig.messageInstance) {
      AhAntdConfig.messageInstance.info(content);
    } else {
      console.warn('Message实例未初始化，请先调用setMessage方法');
    }
  }

  /**
   * 显示通知
   * @param content - 通知内容
   */
  static notification(content: string) {
    if (AhAntdConfig.notificationInstance) {
      AhAntdConfig.notificationInstance.info({
        title: '通知',
        description: content
      });
    } else {
      console.warn('Notification实例未初始化，请先调用setNotification方法');
    }
  }

  /**
   * 显示确认对话框
   * @param content - 对话框内容
   */
  static modal(content: string) {
    if (AhAntdConfig.modalInstance) {
      AhAntdConfig.modalInstance.info({
        title: '提示',
        content: content
      });
    } else {
      console.warn('Modal实例未初始化，请先调用setModal方法');
    }
  }

  /**
   * 自定义日志输出
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static log(...args: any[]) {
    if (AhAntdConfig.getIsDebug()) {
      console.log(...args);
    }
  }
}

export default AhAntdConfig;

// 导出一个别名，短点的
export const ahLog = AhAntdConfig.log;
export { AH_UI_VERSION };
