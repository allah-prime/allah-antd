import { Drawer, theme } from 'antd';
import React, { useEffect, useState } from 'react';
import './index.less';

export interface IAhResizableDrawerProps {
  open: boolean;
  title?: React.ReactNode;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  placement?: 'left' | 'right';
  onClose?: () => void;
  children?: React.ReactNode;
}

const AhResizableDrawer = ({
  open,
  title,
  defaultWidth = 440,
  minWidth = 280,
  maxWidth = 800,
  placement = 'right',
  onClose,
  children
}: IAhResizableDrawerProps) => {
  const { token } = theme.useToken();
  const [width, setWidth] = useState(defaultWidth);

  useEffect(() => {
    setWidth(defaultWidth);
  }, [defaultWidth]);

  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = width;
    const onMove = (moveEvent: PointerEvent) => {
      const delta = placement === 'right' ? startX - moveEvent.clientX : moveEvent.clientX - startX;
      let next = startWidth + delta;
      if (next < minWidth) {
        next = minWidth;
      }
      if (next > maxWidth) {
        next = maxWidth;
      }
      setWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <Drawer
      open={open}
      title={title}
      placement={placement}
      width={width}
      onClose={onClose}
      styles={{ body: { position: 'relative', paddingLeft: placement === 'right' ? 16 : 12 } }}
    >
      <div
        className={
          placement === 'right'
            ? 'ah-resizable-drawer-handle is-left'
            : 'ah-resizable-drawer-handle is-right'
        }
        style={{ background: token.colorBorderSecondary }}
        role="separator"
        aria-orientation="vertical"
        aria-label="拖动调整宽度"
        onPointerDown={startResize}
      />
      {children}
    </Drawer>
  );
};

export default AhResizableDrawer;
