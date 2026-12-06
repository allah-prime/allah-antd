import { Flex, Tag } from 'antd';
import React from 'react';
import SelectSearch, { SelectOptionItem } from '../index';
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

const TAX_GROUPS: ISelectSearchOption<string, TaxGroup>[] = [
  {
    value: 'J13',
    label: 'J13 13% 增值税',
    selectedLabel: 'J13 (13%)',
    searchText: 'J13 13% 增值税',
    data: { code: 'J13', name: '13% 增值税', rate: 13 }
  },
  {
    value: 'J09',
    label: 'J09 9% 交通运输',
    selectedLabel: 'J09 (9%)',
    searchText: 'J09 9% 交通运输',
    data: { code: 'J09', name: '9% 交通运输', rate: 9 }
  },
  {
    value: 'J06',
    label: 'J06 6% 现代服务',
    selectedLabel: 'J06 (6%)',
    searchText: 'J06 6% 现代服务',
    data: { code: 'J06', name: '6% 现代服务', rate: 6 }
  },
  {
    value: 'J00',
    label: 'J00 免税/出口零税率',
    selectedLabel: 'J00 (0%)',
    searchText: 'J00 0% 免税 出口零税率',
    data: { code: 'J00', name: '免税/出口零税率', rate: 0 }
  }
];

const CONTACTS: ISelectSearchOption<number, Contact>[] = [
  {
    value: 101,
    label: '张明',
    searchText: '张明 13800138000',
    data: { id: 101, name: '张明', phone: '138-0013-8000', isDefault: true }
  },
  {
    value: 102,
    label: '李华',
    searchText: '李华 13912345678',
    data: { id: 102, name: '李华', phone: '139-1234-5678' }
  },
  {
    value: 103,
    label: '王芳',
    searchText: '王芳 13688889999',
    data: { id: 103, name: '王芳', phone: '136-8888-9999' }
  }
];

const RichOptionDemo: React.FC = () => {
  const [taxCode, setTaxCode] = React.useState<string | undefined>('J13');
  const [contactId, setContactId] = React.useState<number | undefined>(101);

  return (
    <Flex gap={16} wrap>
      <SelectSearch<string, ISelectSearchOption<string, TaxGroup>>
        style={{ width: 140 }}
        popupMatchSelectWidth={280}
        allowClear
        placeholder="税收组"
        value={taxCode}
        onChange={val => setTaxCode(val as string | undefined)}
        options={TAX_GROUPS}
        optionRender={opt => (
          <SelectOptionItem
            code={opt.data?.code}
            title={opt.data?.name ?? opt.label}
            extra={<Tag color="blue" style={{ marginInlineEnd: 0 }}>{opt.data?.rate}%</Tag>}
          />
        )}
      />
      <SelectSearch<number, ISelectSearchOption<number, Contact>>
        style={{ width: 260 }}
        showSearchBar
        allowClear
        placeholder="选择联系人（可按姓名或电话搜索）"
        value={contactId}
        onChange={val => setContactId(val as number | undefined)}
        options={CONTACTS}
        optionRender={opt => (
          <SelectOptionItem
            title={opt.data?.name ?? opt.label}
            tag={opt.data?.isDefault ? <Tag color="blue" style={{ marginInlineEnd: 0 }}>默认</Tag> : undefined}
            extra={opt.data?.phone}
          />
        )}
      />
    </Flex>
  );
};

export default RichOptionDemo;
