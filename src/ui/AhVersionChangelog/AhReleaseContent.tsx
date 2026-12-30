import { fileUpload2Usage } from '@allahjs/utils';
import { Empty, Tag } from 'antd';
import React, { useMemo } from 'react';
import AhEditor from '../../edit/AhEditor';
import { AhHtmlSandbox } from '../../edit/mdPlus/renderers/AhHtmlSandbox';
import { detectReleaseFormat } from './releaseUtils';
import type { IAhReleaseContentProps, ReleaseFormat } from './types';

const noopUploader = async (): Promise<string> => '';

const NoteBlock: React.FC<{
  content: string;
  format: ReleaseFormat;
  title: string;
  height?: number | string | 'auto';
  showOutline?: boolean;
  showHtmlToolbar?: boolean;
  htmlSourceMode?: 'pre' | 'monaco';
  mdPlus?: IAhReleaseContentProps['mdPlus'];
  onNavigate?: (href: string) => void;
  onAsk?: (question: string) => void;
}> = ({
  content,
  format,
  title,
  height = 'auto',
  showOutline = false,
  showHtmlToolbar = false,
  htmlSourceMode = 'pre',
  mdPlus,
  onNavigate,
  onAsk
}) => {
  const mergedMdPlus = useMemo(
    () => ({
      monacoSourceModal: false,
      ...mdPlus,
      onNavigate: onNavigate ?? mdPlus?.onNavigate,
      onAsk: onAsk ?? mdPlus?.onAsk
    }),
    [mdPlus, onAsk, onNavigate]
  );

  if (format === 'full-html') {
    return (
      <AhHtmlSandbox
        html={content}
        title={title}
        height={height}
        showToolbar={showHtmlToolbar}
        showSourceMode={htmlSourceMode}
        onAsk={onAsk ?? mdPlus?.onAsk}
      />
    );
  }

  return (
    <div className="ah-release-content-editor" data-testid="ah-release-content">
      <AhEditor
        usage={fileUpload2Usage.NORMAL}
        mode={format === 'html-fragment' ? 'html' : 'md'}
        renderMode="normal"
        value={content}
        preview
        bordered={false}
        height={height === 'auto' ? 'auto' : String(height)}
        mdPlus={mergedMdPlus}
        editorOpt={{
          imageUploader: noopUploader,
          fileUploader: noopUploader,
          showOutline,
          outlineMode: 'float'
        }}
      />
    </div>
  );
};

/**
 * 统一发布说明内容渲染组件：
 * - full-html 走严格离线 AhHtmlSandbox；
 * - md-plus / html-fragment 复用 AhEditor preview + mdPlus，消除跨仓重复解析器。
 */
export const AhReleaseContent: React.FC<IAhReleaseContentProps> = ({
  content,
  format,
  title = '版本更新说明',
  techDescription,
  showTechDescription = false,
  height = 'auto',
  showOutline = false,
  showHtmlToolbar = false,
  htmlSourceMode = 'pre',
  mdPlus,
  onNavigate,
  onAsk,
  emptyDescription = '暂无更新说明',
  className
}) => {
  const mainText = (content || '').trim();
  const techText = showTechDescription ? (techDescription || '').trim() : '';

  if (!mainText && !techText) {
    return (
      <div className={`ah-release-content-empty ${className || ''}`.trim()}>
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyDescription} />
      </div>
    );
  }

  const mainFormat = format || detectReleaseFormat(mainText);
  const techFormat = detectReleaseFormat(techText);

  return (
    <div className={`ah-release-content ${className || ''}`.trim()}>
      {mainText && (
        <NoteBlock
          key={`${title}-${mainFormat}`}
          content={mainText}
          format={mainFormat}
          title={title}
          height={height}
          showOutline={showOutline}
          showHtmlToolbar={showHtmlToolbar}
          htmlSourceMode={htmlSourceMode}
          mdPlus={mdPlus}
          onNavigate={onNavigate}
          onAsk={onAsk}
        />
      )}
      {techText && (
        <section className="ah-release-content-tech" data-testid="release-tech-description">
          <div className="ah-release-content-tech-head">
            <h3 className="ah-release-content-tech-title">技术更新说明</h3>
            <Tag color="purple" style={{ marginInlineEnd: 0 }}>
              仅内部可见
            </Tag>
          </div>
          <NoteBlock
            key={`${title}-tech-${techFormat}`}
            content={techText}
            format={techFormat}
            title={`${title}（技术说明）`}
            height={height}
            showOutline={showOutline}
            showHtmlToolbar={showHtmlToolbar}
            htmlSourceMode={htmlSourceMode}
            mdPlus={mdPlus}
            onNavigate={onNavigate}
            onAsk={onAsk}
          />
        </section>
      )}
    </div>
  );
};

export default AhReleaseContent;
