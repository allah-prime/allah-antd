import type { CodeBlockSourceEditorProps } from '@allahjs/tiptap';
import { Modal, message } from 'antd';
import React, { useMemo, useState } from 'react';
import MonacoEditor from '../../Monaco/MonacoEditor';

const JSON_LANGS = new Set(['vis-chart', 'ui-card', 'ui_card', 'uicard', 'llm-ui', 'llm_ui', 'ai-ui', 'ai_ui', 'json']);
const HTML_LANGS = new Set(['widget-html', 'html-widget', 'html']);
const YAML_LANGS = new Set(['vis', 'infographic', 'yaml', 'yml']);

function mapMonacoLanguage(language: string): string {
  const lower = language.trim().toLowerCase();
  if (JSON_LANGS.has(lower)) {
    return 'json';
  }
  if (HTML_LANGS.has(lower)) {
    return 'html';
  }
  if (YAML_LANGS.has(lower)) {
    return 'yaml';
  }
  return 'text';
}

/** 复用 src/edit/Monaco 的围栏源码编辑弹窗 */
export const MonacoSourceModal: React.FC<CodeBlockSourceEditorProps> = ({
  language,
  code,
  onSave,
  onClose
}) => {
  const monacoLanguage = useMemo(() => mapMonacoLanguage(language), [language]);
  const [draft, setDraft] = useState(code);

  const handleOk = () => {
    if (monacoLanguage === 'json') {
      try {
        JSON.parse(draft);
      } catch (error) {
        message.error(`JSON 格式有误：${error instanceof Error ? error.message : '请检查语法'}`);
        return;
      }
    }
    onSave(draft);
  };

  return (
    <Modal
      open
      title={`编辑源码（${language}）`}
      width={760}
      okText="保存"
      cancelText="取消"
      onOk={handleOk}
      onCancel={onClose}
      destroyOnHidden
    >
      <MonacoEditor
        language={monacoLanguage}
        value={draft}
        height={420}
        onChange={(next) => setDraft(next ?? '')}
      />
    </Modal>
  );
};
