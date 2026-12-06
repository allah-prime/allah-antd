import { Switch, theme } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import './index.less';

export interface IAhLogPanelProps {
  text: string;
  defaultFollow?: boolean;
  follow?: boolean;
  onFollowChange?: (follow: boolean) => void;
  height?: number | string;
}

const AhLogPanel = ({
  text,
  defaultFollow = true,
  follow,
  onFollowChange,
  height = 240
}: IAhLogPanelProps) => {
  const { token } = theme.useToken();
  const bodyRef = useRef<HTMLPreElement>(null);
  const [innerFollow, setInnerFollow] = useState(defaultFollow);
  const following = follow ?? innerFollow;

  useEffect(() => {
    if (!following) {
      return;
    }
    const body = bodyRef.current;
    if (body) {
      body.scrollTop = body.scrollHeight;
    }
  }, [text, following]);

  const changeFollow = (next: boolean) => {
    if (follow === undefined) {
      setInnerFollow(next);
    }
    onFollowChange?.(next);
  };

  return (
    <div className="ah-log-panel" style={{ borderColor: token.colorBorderSecondary }}>
      <div className="ah-log-panel-bar">
        <span>跟随底部</span>
        <Switch size="small" checked={following} onChange={changeFollow} />
      </div>
      <pre
        ref={bodyRef}
        className="ah-log-panel-body"
        style={{ height, background: token.colorFillQuaternary, color: token.colorText }}
      >
        {text}
      </pre>
    </div>
  );
};

export default AhLogPanel;
