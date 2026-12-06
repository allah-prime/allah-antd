import { Flex, theme } from 'antd';
import React from 'react';

export interface SelectOptionItemProps {
  /** 主标题（如名称） */
  title: React.ReactNode;
  /** 可选等宽编码前缀（如 CNY、J13、MAT001） */
  code?: React.ReactNode;
  /** 紧跟主标题的小标签（如 默认、客户默认） */
  tag?: React.ReactNode;
  /** 右侧对齐辅助信息（如税率、汇率、电话、天数、单价） */
  extra?: React.ReactNode;
  /** 第二行次级说明（如物料规格、预计到期日） */
  description?: React.ReactNode;
}

/**
 * 复杂下拉项的统一原子布局组件：
 * - 第一行：[等宽编码] [主标题] [标签] ... [右侧等宽数值/辅助信息]
 * - 第二行（可选）：次级说明（自动单行省略）
 */
const SelectOptionItem: React.FC<SelectOptionItemProps> = ({
  title,
  code,
  tag,
  extra,
  description
}) => {
  const { token } = theme.useToken();

  return (
    <Flex vertical gap={4} style={{ width: '100%', minWidth: 0, lineHeight: 1.4 }}>
      <Flex align="center" justify="space-between" gap={8} style={{ width: '100%', minWidth: 0 }}>
        <Flex align="center" gap={8} style={{ minWidth: 0, flex: 1 }}>
          {code !== undefined && code !== null && code !== '' && (
            <span
              style={{
                flexShrink: 0,
                fontFamily: token.fontFamilyCode,
                fontSize: token.fontSizeSM,
                color: token.colorTextSecondary,
                background: token.colorFillQuaternary,
                borderRadius: token.borderRadiusSM,
                padding: '0 4px',
                lineHeight: '20px'
              }}
            >
              {code}
            </span>
          )}
          <span
            style={{
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              color: token.colorText,
              fontWeight: 400
            }}
          >
            {title}
          </span>
          {tag && <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center' }}>{tag}</span>}
        </Flex>
        {extra !== undefined && extra !== null && extra !== '' && (
          <span
            style={{
              flexShrink: 0,
              fontSize: token.fontSizeSM,
              color: token.colorTextSecondary,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap'
            }}
          >
            {extra}
          </span>
        )}
      </Flex>
      {description !== undefined && description !== null && description !== '' && (
        <div
          style={{
            fontSize: token.fontSizeSM,
            color: token.colorTextTertiary,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {description}
        </div>
      )}
    </Flex>
  );
};

export default SelectOptionItem;
