import { Button, Flex } from 'antd';

export default function MultiValueActions({
  count,
  bulk,
  allShown,
  empty,
  searching,
  toggle
}: {
  count: number;
  bulk: boolean;
  allShown: boolean;
  empty: boolean;
  searching: boolean;
  toggle: () => void;
}) {
  return (
    <Flex align="center" justify="space-between" gap={8} className="ah-field-menu-footer">
      <span>{count > 0 ? `已选 ${count} 项` : '未筛选'}</span>
      {bulk && (
        <Button
          type="text"
          color="primary"
          variant="text"
          size="small"
          disabled={empty}
          onClick={toggle}
        >
          {allShown ? '取消全选' : '全选'}
          {searching && '匹配项'}
        </Button>
      )}
    </Flex>
  );
}
