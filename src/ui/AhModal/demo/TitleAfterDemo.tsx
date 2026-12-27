import { Button, Segmented, Space, Tag } from 'antd';
import { useState } from 'react';
import AhModal from '../index';

type ViewMode = 'list' | 'tree';

export default () => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ViewMode>('list');

  return (
    <>
      <Button type="primary" data-testid="open-title-after-modal" onClick={() => setOpen(true)}>
        打开标题扩展模态框
      </Button>
      <AhModal
        title="选择物料"
        titleAfter={
          <Space size={8}>
            <Segmented<ViewMode>
              size="small"
              value={mode}
              onChange={setMode}
              options={[
                { label: '列表', value: 'list' },
                { label: '树形', value: 'tree' },
              ]}
            />
            <Tag color="blue" style={{ marginInlineEnd: 0 }}>
              已添加 2 项
            </Tag>
          </Space>
        }
        titleExtra={<Tag style={{ marginInlineEnd: 0 }}>右侧辅助信息</Tag>}
        data-testid="demo-modal-title-after"
        open={open}
        width={mode === 'tree' ? 760 : 600}
        onCancel={() => setOpen(false)}
        onOk={() => setOpen(false)}
      >
        <div data-testid="demo-modal-mode-content">
          {mode === 'list' ? '当前为列表模式' : '当前为树形模式'}
        </div>
      </AhModal>
    </>
  );
};
