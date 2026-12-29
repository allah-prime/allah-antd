import { asyncUtils } from '@allahjs/utils';
import { Toast } from 'antd-mobile';
import React, { useState } from 'react';
import MobileShell from '../MobileShell';
import AhMobileSourceMark from '../AhSourceMark';
import type { AhMobileMarkGroup, AhMobileSourceMarkConfirmDetail } from '../AhSourceMark/types';
import './AhSourceMarkDemo.less';

const demoGroups: AhMobileMarkGroup[] = [
  {
    key: 'channel',
    title: '来源渠道',
    tagColor: '#1677ff',
    tags: [
      '现场走访',
      { label: '电话沟通', color: '#722ed1' },
      '企业申报',
      '上级交办',
      '同级转办',
      '舆情监测',
      '媒体曝光',
      '群众举报',
      '日常巡查',
      '专项督查',
      '联合检查',
      '系统推送',
      '数据比对',
      '其他部门协查'
    ]
  },
  {
    key: 'intent',
    title: '办事意向',
    tagColor: '#52c41a',
    tags: ['咨询', '投诉', { label: '建议', color: '#fa8c16' }, '预约', '补录']
  },
  {
    key: 'priority',
    title: '紧急程度',
    tags: ['特急', '加急', '普通'],
    allowAdd: false
  }
];

export default () => {
  const [tags, setTags] = useState<string[]>(['现场走访', '咨询']);
  const [tagColorMap, setTagColorMap] = useState<Record<string, string>>({});
  const [tagCategoryMap, setTagCategoryMap] = useState<Record<string, string>>({});
  const [lastLog, setLastLog] = useState('');

  const onConfirm = async (next: string[], detail?: AhMobileSourceMarkConfirmDetail) => {
    await asyncUtils.delay(400);
    if (detail?.customs?.length) {
      setTagColorMap(prev => {
        const nextMap = { ...prev };
        detail.customs?.forEach(item => {
          if (item.color) {
            nextMap[item.name] = item.color;
          }
        });
        return nextMap;
      });
      setTagCategoryMap(prev => {
        const nextMap = { ...prev };
        detail.customs?.forEach(item => {
          nextMap[item.name] = item.tone;
        });
        return nextMap;
      });
    }
    const customsText =
      detail?.customs?.length ?
        `；新增 ${detail.customs.map(item => `${item.name}(${item.tone}${item.color ? `·${item.color}` : ''})`).join('、')}`
      : '';
    const message = `已保存 ${next.length} 个标记${customsText}`;
    setLastLog(message);
    Toast.show({ content: message, position: 'bottom' });
  };

  return (
    <MobileShell title="来源标记" domId="ah-source-mark-demo-shell">
      <div className="ah-source-mark-demo">
        <AhMobileSourceMark
          title="来源标记"
          groups={demoGroups}
          value={tags}
          onChange={setTags}
          onConfirm={onConfirm}
          primaryColor="#1677ff"
          tagColorMap={tagColorMap}
          tagCategoryMap={tagCategoryMap}
          showSearch
          hint="添加 → 待选区 → 确认添加；摘要展示分类依赖 tagCategoryMap（自定义标签）。"
        />
        <div className="ah-source-mark-demo__debug">
          <div className="ah-source-mark-demo__debug-title">当前 value</div>
          <pre className="ah-source-mark-demo__pre">{JSON.stringify(tags, null, 2)}</pre>
          {lastLog ? (
            <>
              <div className="ah-source-mark-demo__debug-title ah-source-mark-demo__debug-title--spaced">
                最近 onConfirm
              </div>
              <div>{lastLog}</div>
            </>
          ) : null}
        </div>
      </div>
    </MobileShell>
  );
};
