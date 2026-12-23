import { Alert, Button, Flex, Space, Typography } from 'antd';
import React from 'react';

/** 判断动态 import() 抛出的错误是否属于可选依赖缺失 */
export function isMissingModuleError(error: unknown, packageName?: string): boolean {
  if (!error) {
    return false;
  }
  const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  const code = (error as { code?: string }).code;
  if (code === 'MODULE_NOT_FOUND' || code === 'ERR_MODULE_NOT_FOUND') {
    return true;
  }
  if (/cannot find module|failed to fetch dynamically imported module|module not found/i.test(msg)) {
    return true;
  }
  if (packageName && msg.includes(packageName) && /resolve|import|find/i.test(msg)) {
    return true;
  }
  return false;
}

export interface MissingDependencyFallbackProps {
  packageName: string;
  label: string;
  onViewSource?: () => void;
}

/** 可选 peer 依赖未安装时的友好降级提示 */
export const MissingDependencyFallback: React.FC<MissingDependencyFallbackProps> = ({
  packageName,
  label,
  onViewSource
}) => (
  <div className="ah-md-plus-card" data-testid="md-plus-missing-dep">
    <div className="ah-md-plus-fallback-body">
      <Alert
        type="info"
        showIcon
        title={`${label}需要安装可选依赖 ${packageName}`}
        description={
          <Flex align="center" justify="space-between" wrap gap={8}>
            <Typography.Text type="secondary">
              执行 <code>{`pnpm add ${packageName}`}</code> 后即可启用完整渲染。
            </Typography.Text>
            {onViewSource ? (
              <Button size="small" onClick={onViewSource}>
                查看源码
              </Button>
            ) : null}
          </Flex>
        }
      />
    </div>
  </div>
);

export interface CodeFallbackViewProps {
  lang: string;
  code: string;
  message?: string;
  onViewSource?: () => void;
}

/** 源码语法异常或渲染失败时的降级展示（严禁白屏） */
export const CodeFallbackView: React.FC<CodeFallbackViewProps> = ({
  lang,
  code,
  message = '内容格式异常，已回退为源码视图',
  onViewSource
}) => (
  <div className="ah-md-plus-card" data-testid="md-plus-code-fallback" data-fallback-lang={lang}>
    <Flex
      align="center"
      justify="space-between"
      wrap
      gap={8}
      className="ah-md-plus-card__header"
    >
      <Space size={8}>
        <Typography.Text className="ah-md-plus-card__title">{lang || 'code'}</Typography.Text>
        <Typography.Text type="secondary" className="ah-md-plus-card__meta">
          {message}
        </Typography.Text>
      </Space>
      {onViewSource ? (
        <Button size="small" onClick={onViewSource}>
          编辑源码
        </Button>
      ) : null}
    </Flex>
    <pre className="ah-md-plus-code-pre">
      <code>{code}</code>
    </pre>
  </div>
);
