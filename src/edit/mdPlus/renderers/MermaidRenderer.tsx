import type { CodeBlockRendererProps } from '@allahjs/tiptap';
import { Flex, Spin, Typography } from 'antd';
import React, { useEffect, useId, useState } from 'react';
import {
  CodeFallbackView,
  MissingDependencyFallback,
  isMissingModuleError
} from '../utils/missingPeerUtils';

/** mermaid 流程图/时序图/ER 图渲染器（动态 import mermaid，严格安全级别） */
export const MermaidRenderer: React.FC<CodeBlockRendererProps> = ({
  language,
  code,
  editable,
  onSwitchToSource
}) => {
  const rawId = useId();
  const safeId = `ah-mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [svg, setSvg] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [missingDep, setMissingDep] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setMissingDep(false);
    setSvg('');

    import('mermaid')
      .then(async (mod) => {
        if (cancelled) {
          return;
        }
        const mermaid = (mod as any).default || mod;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'default'
        });
        const renderId = `${safeId}-${Date.now()}`;
        try {
          const result = await mermaid.render(renderId, code.trim());
          if (!cancelled) {
            setSvg(result.svg || '');
            setLoading(false);
          }
        } catch {
          const leftover = document.getElementById(renderId) || document.getElementById(`d${renderId}`);
          leftover?.remove();
          if (!cancelled) {
            setFailed(true);
            setLoading(false);
          }
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setMissingDep(isMissingModuleError(error, 'mermaid'));
          setFailed(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [code, safeId]);

  if (missingDep) {
    return (
      <MissingDependencyFallback
        packageName="mermaid"
        label="流程图"
        onViewSource={editable ? onSwitchToSource : undefined}
      />
    );
  }

  if (failed) {
    return (
      <CodeFallbackView
        lang={language}
        code={code}
        message="Mermaid 语法或渲染异常，已回退为源码视图"
        onViewSource={editable ? onSwitchToSource : undefined}
      />
    );
  }

  return (
    <div className="ah-md-plus-card" data-testid="markdown-mermaid">
      <Flex align="center" className="ah-md-plus-card__header">
        <Typography.Text className="ah-md-plus-card__title">流程图</Typography.Text>
      </Flex>
      <div className="ah-md-plus-card__body">
        {loading ? (
          <div className="ah-md-plus-placeholder">
            <Spin size="small" />
            <span>流程图渲染中…</span>
          </div>
        ) : (
          <div className="ah-md-plus-svg-wrap" dangerouslySetInnerHTML={{ __html: svg }} />
        )}
      </div>
    </div>
  );
};
