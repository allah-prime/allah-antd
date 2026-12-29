import ATiptap, { ANotion } from '@allahjs/tiptap';
import type { IANotionProps, IATiptapProps, SlashSuggestionItem } from '@allahjs/tiptap';
import { useDebounce } from 'ahooks';
import { Segmented } from 'antd';
import classNames from 'classnames';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IFileObjVoBase } from '@allahjs/utils';
import { IUseType, AhAntdConfig } from '../../ui';
import MonacoEditor, { type IMonacoEditorProps } from '../Monaco/MonacoEditor';
import {
  createMdPlusRenderers,
  createMdPlusSlashItems,
  type IMdPlusConfig
} from '../mdPlus';
import { fileUpload } from '../utils/fileUpload';
import type { IUploadProps, IProgressInfo } from '../../types';
import './index.less';

type IATiptapRenderMode = NonNullable<IATiptapProps['renderMode']>;

/** 业务侧 renderMode；`block` 为块编辑别名，等价于底层 `notion` */
export type IAhEditorRenderMode = IATiptapRenderMode | 'block';

/** 回传 / 赋值的数据格式 */
export type IAhEditorMode = NonNullable<IATiptapProps['mode']>;

/** 编辑器视图模式：富文本 / 纯文本源码 / 分栏（左源码右预览）/ 只读预览 */
export type IAhEditorEditMode = 'rich' | 'source' | 'split' | 'preview';

const DEFAULT_SOURCE_MODES: IAhEditorEditMode[] = ['rich', 'source', 'preview'];

const EDIT_MODE_LABELS: Record<IAhEditorEditMode, string> = {
  rich: '富文本',
  source: '源码',
  split: '分栏',
  preview: '预览'
};

const EDIT_MODE_TIPS: Partial<Record<IAhEditorEditMode, string>> = {
  source: '纯文本 Markdown 源码，完整保留代码块、表格与 md-plus 语法',
  split: '左侧纯文本源码，右侧实时防抖预览（不改写原始源码）',
  preview: '只读预览（不改写原始源码）'
};

export type IAhEditorProps = {
  /**
   * 富文本中的图片、文件的权限，是公开的还是私有的，这个配置会透传给对应的上传接口
   */
  permission?: IUploadProps['permission'];
  /**
   * 获取文件的返回地址接口
   */
  generateSignUrlReq?: (file: IFileObjVoBase) => Promise<string>;
  /**
   * 获取文件的keys
   */
  fileKeyRequest?: (files: IFileObjVoBase[]) => Promise<IFileObjVoBase[]>;
  /**
   * 文件上传接口
   */
  uploadFile?: (
    key: string,
    file: any,
    bucket?: string,
    onProgress?: (v: IProgressInfo) => void
  ) => Promise<string>;
  bucket?: string;
  usage: IUseType;
  /**
   * 回传 / 赋值的数据格式。
   * - `md`：Markdown 字符串（默认）
   * - `html`：HTML 字符串
   * - `json`：Tiptap JSON 对象
   * @default 'md'
   */
  mode?: IAhEditorMode;
  value?: IATiptapProps['value'];
  onChange?: IATiptapProps['onChange'];
  bordered?: IATiptapProps['bordered'];
  /**
   * 渲染的模式：gov 公文 / normal 普通 / custom 自定义 / block 块编辑（底层 notion）
   */
  renderMode?: IAhEditorRenderMode;
  /**
   * 是否是预览模式
   */
  preview?: boolean;
  /**
   * 编辑器容器样式
   */
  style?: IATiptapProps['style'];
  /**
   * 编辑器高度。传 `'auto'` 时随内容撑开、不出现内部滚动条。
   */
  height?: IATiptapProps['height'];
  /**
   * 开启 md-plus 复杂渲染模式（默认关闭，未开启时对老项目零影响）。
   * 传 true 启用全套默认渲染器，或传 IMdPlusConfig 细粒度控制开关与回调。
   */
  mdPlus?: boolean | IMdPlusConfig;
  /**
   * SSE 流式逐字灌入模式（锁定只读 + 100ms 节流 + 未闭合围栏遮罩 + 增量 Diff Patch）
   */
  streaming?: boolean;
  /**
   * 是否允许切换到纯文本源码 / 分栏 / 只读预览模式。
   * - `true`：显示 `['rich', 'source', 'preview']` 切换栏
   * - 传入数组：按指定顺序展示可用视图模式
   * - 默认关闭，对老调用方零影响
   */
  allowSourceMode?: boolean | IAhEditorEditMode[];
  /**
   * 受控视图模式。仅传 `editMode="source"` 且未开启 `allowSourceMode` 时直接渲染纯源码编辑器，不显示切换栏。
   */
  editMode?: IAhEditorEditMode;
  /**
   * 非受控初始视图模式
   * @default 'rich'
   */
  defaultEditMode?: IAhEditorEditMode;
  /**
   * 视图模式变化回调
   */
  onEditModeChange?: (editMode: IAhEditorEditMode) => void;
  /**
   * 源码模式透传给 MonacoEditor 的配置
   */
  sourceEditorOpt?: Partial<IMonacoEditorProps>;
  /**
   * 透传底层编辑器 props。
   * block 模式可传 IANotionProps（extraExtensions / mentionItems / slashItems 等）；
   * 其它模式为 IATiptapProps（含 mentionItems，所有模式均支持 @ 提及）。
   */
  editorOpt?: IATiptapProps & Partial<IANotionProps>;
  /**
   * @deprecated 请使用 editorOpt
   */
  tideOpt?: IATiptapProps & Partial<IANotionProps>;
};

const resolveRenderMode = (renderMode?: IAhEditorRenderMode): IATiptapRenderMode | undefined => {
  if (renderMode === 'block') {
    return 'notion';
  }
  return renderMode;
};

const AhEditor: React.FC<IAhEditorProps> = (rawProps) => {
  const {
    value,
    onChange,
    preview = false,
    mode = 'md',
    style,
    height,
    mdPlus,
    streaming = false,
    allowSourceMode,
    editMode,
    defaultEditMode = 'rich',
    onEditModeChange,
    sourceEditorOpt,
    ...props
  } = rawProps;
  const isValueControlled = Object.prototype.hasOwnProperty.call(rawProps, 'value');
  const [innerValue, setInnerValue] = useState<any>(value);
  const [innerEditMode, setInnerEditMode] = useState<IAhEditorEditMode>(defaultEditMode);
  const richReadyRef = useRef(false);
  const richUserInteractedRef = useRef(false);
  const resolvedValue = isValueControlled ? value : innerValue;
  const stringValue = typeof resolvedValue === 'string' ? resolvedValue : '';
  const debouncedPreviewValue = useDebounce(stringValue, { wait: 250 });

  const uploadConfig = AhAntdConfig.getUploadConfig();

  const fileKeyRequest = props.fileKeyRequest || uploadConfig.fileKeyRequest;
  const generateSignUrlReq = props.generateSignUrlReq || uploadConfig.generateSignUrlReq;
  const uploadFile = props.uploadFile || uploadConfig.uploadFile;
  const editorOpt = props.editorOpt || props.tideOpt;
  const renderMode = resolveRenderMode(
    (editorOpt?.renderMode as IAhEditorRenderMode) || props.renderMode
  );

  const {
    imageUploader: customImageUploader,
    fileUploader: customFileUploader,
    height: editorHeight,
    codeBlockRenderers: userCodeBlockRenderers,
    slashItems: userSlashItems,
    enableCallout: userEnableCallout,
    enableMath: userEnableMath,
    ...restEditorOpt
  } = editorOpt || {};
  const resolvedHeight = editorHeight ?? height;

  const mdPlusEnabled = Boolean(mdPlus);
  const mdPlusConfig = typeof mdPlus === 'object' ? mdPlus : undefined;
  const onAskRef = useRef(mdPlusConfig?.onAsk);
  const onNavigateRef = useRef(mdPlusConfig?.onNavigate);
  onAskRef.current = mdPlusConfig?.onAsk;
  onNavigateRef.current = mdPlusConfig?.onNavigate;

  const mdPlusRenderers = useMemo(() => {
    if (!mdPlusEnabled) {
      return undefined;
    }
    return createMdPlusRenderers({
      ...mdPlusConfig,
      onAsk: (question) => onAskRef.current?.(question),
      onNavigate: mdPlusConfig?.onNavigate
        ? (href) => onNavigateRef.current?.(href)
        : undefined
    });
    // 仅在能力开关 / 自定义渲染器 / Monaco 弹窗配置变化时重建，保证流式期间引用稳定
  }, [
    mdPlusEnabled,
    mdPlusConfig?.monacoSourceModal,
    mdPlusConfig?.customRenderers,
    mdPlusConfig?.features?.visChart,
    mdPlusConfig?.features?.uiCard,
    mdPlusConfig?.features?.widgetHtml,
    mdPlusConfig?.features?.mermaid,
    mdPlusConfig?.features?.infographic
  ]);

  const mergedCodeBlockRenderers = useMemo(() => {
    if (!mdPlusRenderers && !userCodeBlockRenderers) {
      return undefined;
    }
    return {
      ...(mdPlusRenderers || {}),
      ...(userCodeBlockRenderers || {})
    };
  }, [mdPlusRenderers, userCodeBlockRenderers]);

  const mergedSlashItems = useMemo(() => {
    if (!mdPlusEnabled || mdPlusConfig?.enableSlashItems === false) {
      return userSlashItems;
    }
    const presetItems = createMdPlusSlashItems(mdPlusConfig?.features);
    if (!userSlashItems) {
      return presetItems;
    }
    if (typeof userSlashItems === 'function') {
      return (editor: Parameters<typeof userSlashItems>[0]): SlashSuggestionItem[] => [
        ...presetItems,
        ...userSlashItems(editor)
      ];
    }
    return [...presetItems, ...userSlashItems];
  }, [
    mdPlusEnabled,
    mdPlusConfig?.enableSlashItems,
    mdPlusConfig?.features?.visChart,
    mdPlusConfig?.features?.uiCard,
    mdPlusConfig?.features?.widgetHtml,
    mdPlusConfig?.features?.mermaid,
    mdPlusConfig?.features?.callout,
    userSlashItems
  ]);

  const resolvedEnableCallout =
    userEnableCallout ?? (mdPlusEnabled ? mdPlusConfig?.features?.callout !== false : false);
  const resolvedEnableMath =
    userEnableMath ?? (mdPlusEnabled ? mdPlusConfig?.features?.math !== false : false);

  const hasCustomUploaders = Boolean(customImageUploader && customFileUploader);

  useEffect(() => {
    if (preview || streaming || hasCustomUploaders) {
      return;
    }
    if (typeof props.permission === 'undefined') {
      console.error('富文本编辑器permission参数未配置，文件上传后将默认仅登录后可查看');
    }
    if (!fileKeyRequest || !generateSignUrlReq || !uploadFile) {
      console.error(
        '富文本编辑器上传配置错误：需配置 fileKeyRequest、uploadFile、generateSignUrlReq，否则图片与文件均无法上传'
      );
    }
  }, []);

  const mediaUploader = useMemo(() => {
    return async (file: File, onProgress: (progress: number) => void) => {
      const urlObj = await fileUpload(
        file,
        fileKeyRequest,
        uploadFile,
        generateSignUrlReq,
        props.usage,
        props.permission,
        props.bucket,
        ({ percent }) => {
          const p = typeof percent === 'number' ? percent : 0;
          onProgress(p <= 1 ? p * 100 : p);
        }
      );
      return urlObj.url;
    };
  }, [
    fileKeyRequest,
    uploadFile,
    generateSignUrlReq,
    props.usage,
    props.permission,
    props.bucket
  ]);

  const imageUploader = customImageUploader || mediaUploader;
  const fileUploader = customFileUploader || customImageUploader || mediaUploader;

  const canUseSourceMode = !preview && !streaming && (mode === 'md' || mode === 'html');
  const availableEditModes = useMemo<IAhEditorEditMode[]>(() => {
    if (!canUseSourceMode || !allowSourceMode) {
      return [];
    }
    return Array.isArray(allowSourceMode) ? allowSourceMode : DEFAULT_SOURCE_MODES;
  }, [canUseSourceMode, allowSourceMode]);

  const showModeBar = availableEditModes.length > 0;
  const rawActiveEditMode: IAhEditorEditMode = editMode ?? innerEditMode;
  const activeEditMode: IAhEditorEditMode = canUseSourceMode
    ? showModeBar && !availableEditModes.includes(rawActiveEditMode)
      ? availableEditModes[0]
      : rawActiveEditMode
    : 'rich';

  useEffect(() => {
    if (activeEditMode === 'rich') {
      richReadyRef.current = false;
      richUserInteractedRef.current = false;
    }
  }, [activeEditMode]);

  const handleEditModeChange = (nextMode: IAhEditorEditMode) => {
    if (editMode === undefined) {
      setInnerEditMode(nextMode);
    }
    onEditModeChange?.(nextMode);
  };

  const emitValueChange = (nextValue: any, editorInstance?: any) => {
    if (!isValueControlled) {
      setInnerValue(nextValue);
    }
    (onChange as ((v: any, editor?: any) => void) | undefined)?.(nextValue, editorInstance);
  };

  const handleRichReady = (editorInstance: any) => {
    richReadyRef.current = true;
    restEditorOpt.onReady?.(editorInstance);
  };

  const handleRichChange = (nextValue: any, editorInstance: any) => {
    // 切换栏开启时，未发生真实用户交互前的初始化/TrailingNode 事务不得回写覆盖原始源码
    if (showModeBar && !richUserInteractedRef.current) {
      return;
    }
    if (renderMode !== 'notion' && !richReadyRef.current) {
      return;
    }
    if (nextValue === resolvedValue) {
      return;
    }
    emitValueChange(nextValue, editorInstance);
  };

  const markRichUserInteracted = () => {
    richUserInteractedRef.current = true;
  };

  const renderRichEditor = (options?: {
    overrideValue?: any;
    overrideEditable?: boolean;
    omitOnChange?: boolean;
    overrideHeight?: IATiptapProps['height'];
    overrideStyle?: IATiptapProps['style'];
    hideOutline?: boolean;
    overrideBordered?: boolean;
  }) => {
    const targetValue = options?.overrideValue !== undefined ? options.overrideValue : resolvedValue;
    const targetEditable = options?.overrideEditable ?? !preview;
    const targetHeight = options?.overrideHeight !== undefined ? options.overrideHeight : resolvedHeight;
    const targetStyle = options?.overrideStyle !== undefined ? options.overrideStyle : style;
    const targetBordered = options?.overrideBordered ?? props.bordered;
    const targetOnChange = options?.omitOnChange ? undefined : handleRichChange;

    if (renderMode === 'notion') {
      return (
        <ANotion
          {...restEditorOpt}
          {...(options?.hideOutline ? { showOutline: false } : {})}
          {...(targetBordered !== undefined ? { bordered: targetBordered } : {})}
          value={targetValue}
          onChange={targetOnChange}
          onReady={options?.omitOnChange ? undefined : handleRichReady}
          mode={mode}
          editable={targetEditable}
          streaming={streaming}
          codeBlockRenderers={mergedCodeBlockRenderers}
          slashItems={mergedSlashItems}
          enableCallout={resolvedEnableCallout}
          enableMath={resolvedEnableMath}
          imageUploader={imageUploader}
          fileUploader={fileUploader}
          style={targetStyle}
          height={targetHeight}
        />
      );
    }

    return (
      <ATiptap
        {...restEditorOpt}
        {...(options?.hideOutline ? { showOutline: false } : {})}
        value={targetValue}
        onChange={targetOnChange}
        onReady={options?.omitOnChange ? undefined : handleRichReady}
        mode={mode}
        imageUploader={imageUploader}
        fileUploader={fileUploader}
        editable={targetEditable}
        streaming={streaming}
        codeBlockRenderers={mergedCodeBlockRenderers}
        enableCallout={resolvedEnableCallout}
        enableMath={resolvedEnableMath}
        renderMode={renderMode}
        bordered={targetBordered}
        style={targetStyle}
        height={targetHeight}
      />
    );
  };

  // 零回归快路径：未开启源码切换栏且处于富文本模式时，保持原有 DOM 结构不变
  if (!showModeBar && activeEditMode === 'rich') {
    return renderRichEditor();
  }

  const monacoLanguage = mode === 'html' ? 'html' : 'markdown';
  const hasFixedHeight = resolvedHeight !== undefined && resolvedHeight !== 'auto';
  const fallbackSourceHeight = sourceEditorOpt?.height ?? 420;
  const sourceHeight = hasFixedHeight ? '100%' : fallbackSourceHeight;
  const modeTip =
    mode === 'html' && (activeEditMode === 'source' || activeEditMode === 'split')
      ? '纯文本 HTML 源码'
      : EDIT_MODE_TIPS[activeEditMode];

  const renderSourceEditor = (border: boolean) => (
    <MonacoEditor
      {...sourceEditorOpt}
      language={sourceEditorOpt?.language ?? monacoLanguage}
      value={stringValue}
      height={sourceHeight}
      border={border}
      options={{
        formatOnType: false,
        formatOnPaste: false,
        wordWrap: 'on',
        ...sourceEditorOpt?.options
      }}
      onChange={(nextValue, event) => {
        emitValueChange(nextValue ?? '');
        sourceEditorOpt?.onChange?.(nextValue, event);
      }}
    />
  );

  // 仅传 editMode="source" 且无切换栏时，直接渲染纯源码编辑器
  if (!showModeBar && activeEditMode === 'source') {
    return renderSourceEditor(sourceEditorOpt?.border ?? props.bordered !== false);
  }

  const shellStyle: React.CSSProperties = {
    ...style,
    ...(hasFixedHeight ? { height: resolvedHeight } : {})
  };

  return (
    <div
      className={classNames('ah-editor-mode-shell', {
        'ah-editor-mode-shell--bordered': props.bordered !== false
      })}
      style={shellStyle}
    >
      {showModeBar && (
        <div
          className="ah-editor-mode-bar"
          onClick={(event) => event.stopPropagation()}
        >
          <Segmented<IAhEditorEditMode>
            size="small"
            data-testid="ah-editor-mode-switch"
            value={activeEditMode}
            onChange={handleEditModeChange}
            options={availableEditModes.map((m) => ({
              label: EDIT_MODE_LABELS[m],
              value: m
            }))}
          />
          {modeTip && <span className="ah-editor-mode-tip">{modeTip}</span>}
        </div>
      )}
      <div
        className={classNames('ah-editor-mode-body', {
          'ah-editor-mode-body--auto': !hasFixedHeight,
          'ah-editor-mode-body--split': activeEditMode === 'split'
        })}
      >
        {activeEditMode === 'rich' && (
          <div
            className="ah-editor-mode-pane ah-editor-mode-pane--full"
            onPointerDownCapture={markRichUserInteracted}
            onKeyDownCapture={markRichUserInteracted}
            onPasteCapture={markRichUserInteracted}
            onDropCapture={markRichUserInteracted}
            onBeforeInputCapture={markRichUserInteracted}
          >
            {renderRichEditor({
              overrideHeight: hasFixedHeight ? '100%' : resolvedHeight,
              overrideStyle: hasFixedHeight ? { height: '100%' } : undefined,
              overrideBordered: false
            })}
          </div>
        )}
        {activeEditMode === 'source' && (
          <div className="ah-editor-mode-pane ah-editor-mode-pane--full">
            {renderSourceEditor(false)}
          </div>
        )}
        {activeEditMode === 'split' && (
          <>
            <div
              className="ah-editor-mode-pane ah-editor-mode-pane--source"
              style={hasFixedHeight ? undefined : { height: fallbackSourceHeight }}
            >
              {renderSourceEditor(false)}
            </div>
            <div
              className="ah-editor-mode-pane ah-editor-mode-pane--preview"
              style={hasFixedHeight ? undefined : { maxHeight: fallbackSourceHeight }}
            >
              {renderRichEditor({
                overrideValue: debouncedPreviewValue,
                overrideEditable: false,
                omitOnChange: true,
                overrideHeight: 'auto',
                overrideStyle: undefined,
                hideOutline: true,
                overrideBordered: false
              })}
            </div>
          </>
        )}
        {activeEditMode === 'preview' && (
          <div className="ah-editor-mode-pane ah-editor-mode-pane--preview-full">
            {renderRichEditor({
              overrideValue: stringValue,
              overrideEditable: false,
              omitOnChange: true,
              overrideHeight: 'auto',
              overrideStyle: undefined,
              overrideBordered: false
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AhEditor;
