import { Flex } from 'antd';
import React from 'react';
import SelectSearch from '../index';
import type { ISelectSearchOption } from '../../interface/component';

interface TaxGroup {
  code: string;
  name: string;
  rate: number;
}

interface Contact {
  id: number;
  name: string;
  phone: string;
  isDefault?: boolean;
}

const TAX_GROUPS: TaxGroup[] = [
  { code: 'J13', name: '13% 增值税', rate: 13 },
  { code: 'J09', name: '9% 交通运输', rate: 9 },
  { code: 'J06', name: '6% 现代服务', rate: 6 },
  { code: 'J00', name: '免税/出口零税率', rate: 0 }
];

const CONTACTS: Contact[] = [
  { id: 101, name: '张明', phone: '138-0013-8000', isDefault: true },
  { id: 102, name: '李华', phone: '139-1234-5678' },
  { id: 103, name: '王芳', phone: '136-8888-9999' }
];

/**
 * 声明式配置渲染：直接传 records + optionConfig，无需手写 optionRender JSX
 */
const RichOptionDemo: React.FC = () => {
  const [taxCode, setTaxCode] = React.useState<string | undefined>('J13');
  const [contactId, setContactId] = React.useState<number | undefined>(101);

  return (
    <Flex gap={16} wrap>
      <SelectSearch<string, ISelectSearchOption<string, TaxGroup>, TaxGroup>
        style={{ width: 140 }}
        popupMatchSelectWidth={280}
        allowClear
        placeholder="税收组"
        value={taxCode}
        onChange={val => setTaxCode(val as string | undefined)}
        records={TAX_GROUPS}
        optionConfig={{
          value: 'code',
          code: 'code',
          title: 'name',
          extra: row => ({ text: `${row.rate}%`, color: 'blue' }),
          selectedLabel: row => `${row.code} (${row.rate}%)`,
          searchFields: ['code', 'name', 'rate']
        }}
      />
      <SelectSearch<number, ISelectSearchOption<number, Contact>, Contact>
        style={{ width: 260 }}
        showSearchBar
        allowClear
        placeholder="选择联系人（可按姓名或电话搜索）"
        value={contactId}
        onChange={val => setContactId(val as number | undefined)}
        records={CONTACTS}
        optionConfig={{
          value: 'id',
          title: 'name',
          tag: row => (row.isDefault ? { text: '默认', color: 'blue' } : undefined),
          extra: 'phone',
          searchFields: ['name', 'phone']
        }}
      />
    </Flex>
  );
};

export default RichOptionDemo;
