import type { CodeBlockRendererProps } from '@allahjs/tiptap';
import { Flex, Spin, Typography } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import {
  CodeFallbackView,
  MissingDependencyFallback,
  isMissingModuleError
} from '../utils/missingPeerUtils';

/** infographic 声明式信息图渲染器（动态 import @antv/infographic） */
export const InfographicRenderer: React.FC<CodeBlockRendererProps> = ({
  language,
  code,
  editable,
  onSwitchToSource
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [missingDep, setMissingDep] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let instance: { render: (syntax: string) => void; destroy: () => void } | null = null;

    setLoading(true);
    setFailed(false);
    setMissingDep(false);

    import('@antv/infographic')
      .then(({ Infographic }) => {
        if (cancelled || !containerRef.current) {
          return;
        }
        try {
          instance = new Infographic({
            container: containerRef.current
          });
          if (cancelled) {
            instance.destroy();
            instance = null;
            return;
          }
          instance.render(code);
          setLoading(false);
        } catch (error) {
          instance?.destroy();
          instance = null;
          throw error;
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setMissingDep(isMissingModuleError(error, '@antv/infographic'));
          setFailed(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      instance?.destroy();
      instance = null;
    };
  }, [code]);

  if (missingDep) {
    return (
      <MissingDependencyFallback
        packageName="@antv/infographic"
        label="信息图"
        onViewSource={editable ? onSwitchToSource : undefined}
      />
    );
  }

  if (failed) {
    return (
      <CodeFallbackView
        lang={language}
        code={code}
        message="信息图语法或渲染异常，已回退为源码视图"
        onViewSource={editable ? onSwitchToSource : undefined}
      />
    );
  }

  return (
    <div className="ah-md-plus-card" data-testid="markdown-infographic">
      <Flex align="center" className="ah-md-plus-card__header">
        <Typography.Text className="ah-md-plus-card__title">信息图</Typography.Text>
      </Flex>
      <div className="ah-md-plus-card__body">
        {loading ? (
          <div className="ah-md-plus-placeholder">
            <Spin size="small" />
            <span>信息图加载中…</span>
          </div>
        ) : null}
        <div
          ref={containerRef}
          style={{
            width: '100%',
            minHeight: 200,
            display: loading ? 'none' : 'block'
          }}
        />
      </div>
    </div>
  );
};
