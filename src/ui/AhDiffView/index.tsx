import { theme } from 'antd';
import React, { useMemo } from 'react';
import './index.less';

export interface IAhDiffRow {
  kind: 'same' | 'add' | 'del';
  text: string;
}

export interface IAhDiffViewProps {
  before: string;
  after: string;
  emptyText?: string;
}

const MAX_CELLS = 40000;

export const diffLines = (before: string, after: string): IAhDiffRow[] => {
  const left = before.split('\n');
  const right = after.split('\n');
  if (left.length * right.length > MAX_CELLS) {
    return [
      { kind: 'del', text: before },
      { kind: 'add', text: after }
    ];
  }
  const scores: number[][] = [];
  for (let i = 0; i <= left.length; i += 1) {
    scores[i] = [];
    for (let j = 0; j <= right.length; j += 1) {
      scores[i][j] = 0;
    }
  }
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      if (left[i] === right[j]) {
        scores[i][j] = scores[i + 1][j + 1] + 1;
      } else if (scores[i + 1][j] >= scores[i][j + 1]) {
        scores[i][j] = scores[i + 1][j];
      } else {
        scores[i][j] = scores[i][j + 1];
      }
    }
  }
  const rows: IAhDiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      rows.push({ kind: 'same', text: left[i] });
      i += 1;
      j += 1;
    } else if (scores[i + 1][j] >= scores[i][j + 1]) {
      rows.push({ kind: 'del', text: left[i] });
      i += 1;
    } else {
      rows.push({ kind: 'add', text: right[j] });
      j += 1;
    }
  }
  while (i < left.length) {
    rows.push({ kind: 'del', text: left[i] });
    i += 1;
  }
  while (j < right.length) {
    rows.push({ kind: 'add', text: right[j] });
    j += 1;
  }
  return rows;
};

const prefixOf = (kind: IAhDiffRow['kind']) => {
  if (kind === 'add') {
    return '+';
  }
  if (kind === 'del') {
    return '-';
  }
  return ' ';
};

const AhDiffView = ({ before, after, emptyText }: IAhDiffViewProps) => {
  const { token } = theme.useToken();
  const rows = useMemo(() => {
    const raw = diffLines(before, after);
    return raw.map((row, lineNo) => ({ ...row, id: `${row.kind}-${lineNo}-${row.text.slice(0, 16)}` }));
  }, [before, after]);
  if (!before && !after) {
    return <div className="ah-diff-view-empty">{emptyText || '没有可对比的内容'}</div>;
  }
  return (
    <pre className="ah-diff-view" style={{ background: token.colorFillQuaternary, color: token.colorText }}>
      {rows.map(row => (
        <div key={row.id} className={`ah-diff-view-row is-${row.kind}`}>
          <span className="ah-diff-view-mark">{prefixOf(row.kind)}</span>
          <span>{row.text || ' '}</span>
        </div>
      ))}
    </pre>
  );
};

export default AhDiffView;
