import { ProConfigProvider, ProTable, type ProColumns } from '@ant-design/pro-components';
import { Card, Space, Typography } from 'antd';
import React, { useState } from 'react';
import { AhFormDetail, AhMoney, AhNumber, AhProTable, ahValueTypeMap, type AhValueType, type IAhFormDetailColumn } from '@allahjs/antd';

interface DemoRow {
  id: number;
  billNo: string;
  orderQty: string;
  price: string;
  amount: string;
  taxRate: string;
}

const tableColumns: ProColumns<DemoRow, AhValueType>[] = [
  { title: '单号', dataIndex: 'billNo' },
  { title: '数量', dataIndex: 'orderQty', valueType: 'ahQty', align: 'right' },
  { title: '单价', dataIndex: 'price', valueType: 'ahPrice', align: 'right' },
  { title: '含税金额', dataIndex: 'amount', valueType: 'ahMoney', align: 'right' },
  { title: '税率', dataIndex: 'taxRate', valueType: 'ahPercent', align: 'right' }
];

const tableRows: DemoRow[] = [
  {
    id: 1,
    billNo: 'PO202612080001',
    orderQty: '120.000000000',
    price: '45.000000',
    amount: '5625.000000',
    taxRate: '13.0000'
  },
  {
    id: 2,
    billNo: 'PO202612080002',
    orderQty: '45000.000000000',
    price: '0.125000',
    amount: '13805.309735',
    taxRate: '9.5000%'
  }
];

const ahTableRows: DemoRow[] = [
  {
    id: 1,
    billNo: 'PO202612080003',
    orderQty: '75.000000000',
    price: '18.500000',
    amount: '1387.500000',
    taxRate: '6.0000'
  }
];

interface DetailData {
  id: number;
  totalAmount: string;
  orderQty: string;
  taxRate: string;
}

const BasicDemo: React.FC = () => {
  const [detailData, setDetailData] = useState<DetailData>({
    id: 1,
    totalAmount: '6975.000000',
    orderQty: '125.000000000',
    taxRate: '13.0000'
  });

  const detailColumns: IAhFormDetailColumn<DetailData>[] = [
    { title: '含税金额', dataIndex: 'totalAmount', valueType: 'ahMoney' },
    { title: '订单数量', dataIndex: 'orderQty', valueType: 'ahQty' },
    { title: '税率', dataIndex: 'taxRate', valueType: 'ahPercent' }
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <ProConfigProvider valueTypeMap={ahValueTypeMap}>
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Card size="small" title="基础组件">
            <Space size={24} wrap>
              <Typography.Text>
                金额：<AhMoney value="5625.000000" />
              </Typography.Text>
              <Typography.Text>
                带符号负金额：<AhMoney value="-1234.500000" symbol="¥" colorize />
              </Typography.Text>
              <Typography.Text>
                高精度单价：<AhMoney value="13805.309735" />
              </Typography.Text>
              <Typography.Text>
                数量：<AhNumber value="45000.000000000" />
              </Typography.Text>
              <Typography.Text>
                空值：<AhMoney value={null} />
              </Typography.Text>
            </Space>
          </Card>

          <Card size="small" title="ProTable 自定义 valueType">
            <ProTable<DemoRow, Record<string, never>, AhValueType>
              rowKey="id"
              search={false}
              options={false}
              pagination={false}
              columns={tableColumns}
              dataSource={tableRows}
            />
          </Card>

          <Card size="small" title="AhFormDetail 只读与行内编辑">
            <AhFormDetail<DetailData>
              column={3}
              dataSource={detailData}
              columns={detailColumns}
              editable
              onFieldSave={async (val, col, rec) => {
                const key = col.dataIndex as keyof DetailData;
                setDetailData({ ...rec, [key]: String(val ?? '') });
                return true;
              }}
            />
            <pre aria-label="保存结果">{JSON.stringify(detailData)}</pre>
          </Card>
        </Space>
      </ProConfigProvider>

      <Card size="small" title="AhProTable 默认内置 valueType（无需外层 ProConfigProvider）">
        <AhProTable<DemoRow, Record<string, unknown>, AhValueType>
          rowKey="id"
          search={false}
          options={false}
          autoPagination={false}
          pagination={false}
          alonePage={false}
          containerStyle={{ height: 180 }}
          columns={tableColumns as ProColumns<DemoRow, AhValueType>[]}
          request={async () => ({
            data: ahTableRows,
            records: ahTableRows,
            total: ahTableRows.length,
            success: true
          })}
        />
      </Card>
    </Space>
  );
};

export default BasicDemo;
