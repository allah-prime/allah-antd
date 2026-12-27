import { ExclamationCircleFilled, InfoCircleFilled } from '@ant-design/icons';
import { Popover } from 'antd';
import React from 'react';
import type { IAhPageTitleTip } from '../ahAntdTypes';
import './filterBar.less';

export type IAhTitleTipProps = {
  /** 提示内容：传字符串/ReactNode 时默认渲染黄色警告图标，传对象可配置类型、标题与弹层行为 */
  tip: React.ReactNode | IAhPageTitleTip;
  /** 触发按钮附加类名 */
  className?: string;
};

const isTitleTipObject = (tip: React.ReactNode | IAhPageTitleTip): tip is IAhPageTitleTip => {
  return typeof tip === 'object' && tip !== null && !React.isValidElement(tip) && 'content' in tip;
};

/**
 * 标题旁的可点击提示/警告图标（Popover 弹出说明）
 */
export const AhTitleTip: React.FC<IAhTitleTipProps> = ({ tip, className }) => {
  const config: IAhPageTitleTip = isTitleTipObject(tip) ? tip : { content: tip };
  const {
    title,
    content,
    type = 'warning',
    trigger = 'click',
    icon,
    maxWidth = 360,
    placement = 'bottomLeft'
  } = config;

  const resolvedTitle = title ?? (type === 'warning' ? '注意事项' : '功能说明');
  const resolvedIcon =
    icon ?? (type === 'info' ? <InfoCircleFilled /> : <ExclamationCircleFilled />);
  const ariaLabel = typeof resolvedTitle === 'string' ? resolvedTitle : '查看提示';
  const triggerClassName = [
    'ah-title-tip-trigger',
    `ah-title-tip-trigger-${type}`,
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Popover
      trigger={trigger}
      placement={placement}
      title={resolvedTitle}
      content={
        <div className="ah-title-tip-content" style={{ maxWidth }}>
          {content}
        </div>
      }
    >
      <button type="button" className={triggerClassName} aria-label={ariaLabel}>
        {resolvedIcon}
      </button>
    </Popover>
  );
};

export default AhTitleTip;
