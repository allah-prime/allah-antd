import { ModalForm } from '@ant-design/pro-components';
import { FileUpload2Fun, fileUpload2Usage } from '@allahjs/utils';
import { Button, Progress, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useMemo, useRef, useState } from 'react';
import AhAntdConfig from '../utils/AhAntdConfig';
import useScheduleRequest, { type ICompatAsyncTaskScheduleVo } from '../hooks/useScheduleRequest';
import FileUpload from './FileUpload';
import { ButtonType } from 'antd/lib/button/buttonHelpers';
import type { IUploadProps } from '../../types';

export type IFileImportModalProps = {
  /**
   * 文件上传完成后的回调
   */
  importReq: (fileId: string) => Promise<ICompatAsyncTaskScheduleVo>;
  /**
   * 导入的按钮名称
   */
  label?: string;
  /**
   * 上传组件的配置
   */
  uploadProps?: IUploadProps;
  /**
   * 图标
   */
  icon?: React.ReactNode;
  /**
   * 样式类型
   */
  type?: ButtonType;
  /**
   * 上传按钮的点击事件 - 返回true就打开弹窗
   */
  onClick?: () => boolean;
};

/** 导入结束态 extraData 通用形状（有则展示，无则保持旧 UI） */
type IImportExtraData = {
  successCount?: number;
  failList?: Array<Record<string, any>>;
  res?: string;
};

type IFailRow = Record<string, any>;

const { Paragraph } = Typography;

/**
 * 常见失败列中文名；未知键回退为原字段名。
 * row／reason 为约定必显；其余为现网导入 payload 常见附加键（有则显示）。
 */
const FAIL_COL_LABELS: Record<string, string> = {
  row: '行号',
  reason: '失败原因',
  id: 'ID',
  complianceMatters: '合规事项',
  policyId: '政策ID'
};

/** 列优先顺序：先必显，再常见附加键，其余按出现顺序追加 */
const FAIL_COL_PREFERRED = ['row', 'reason', 'id', 'complianceMatters', 'policyId'];

/**
 * 将 failList 项规范成对象行；非对象项落到 reason，避免表格崩溃
 */
const normalizeFailList = (list: unknown[]): IFailRow[] => {
  const rows: IFailRow[] = [];
  list.forEach((item, index) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      rows.push(item as IFailRow);
      return;
    }
    let reasonText = '-';
    if (item !== undefined && item !== null) {
      reasonText = String(item);
    }
    rows.push({
      row: index + 1,
      reason: reasonText
    });
  });
  return rows;
};

/**
 * 从进度 VO 中安全取出导入结果；无有效字段时返回 null（兼容存量后端）
 */
const pickImportExtra = (extraData: unknown): IImportExtraData | null => {
  if (!extraData || typeof extraData !== 'object') {
    return null;
  }
  const ed = extraData as IImportExtraData;
  let failList: IFailRow[] | undefined;
  if (Array.isArray(ed.failList) && ed.failList.length > 0) {
    failList = normalizeFailList(ed.failList);
  }
  const hasSuccessCount =
    ed.successCount !== undefined &&
    ed.successCount !== null &&
    !Number.isNaN(Number(ed.successCount));
  const hasFailList = !!failList && failList.length > 0;
  const hasRes = typeof ed.res === 'string' && ed.res.length > 0;
  if (!hasSuccessCount && !hasFailList && !hasRes) {
    return null;
  }
  return {
    successCount: hasSuccessCount ? Number(ed.successCount) : undefined,
    failList,
    res: hasRes ? ed.res : undefined
  };
};

const getFailColWidth = (key: string): number | undefined => {
  if (key === 'row') {
    return 72;
  }
  if (key === 'reason') {
    return undefined;
  }
  return 120;
};

const formatFailCell = (val: unknown): string => {
  if (val === undefined || val === null || val === '') {
    return '-';
  }
  return String(val);
};

const buildFailColumns = (failList: IFailRow[]): ColumnsType<IFailRow> => {
  const keySet = new Set<string>();
  failList.slice(0, 20).forEach(item => {
    Object.keys(item).forEach(k => keySet.add(k));
  });
  const ordered = [
    ...FAIL_COL_PREFERRED.filter(k => keySet.has(k)),
    ...Array.from(keySet).filter(k => !FAIL_COL_PREFERRED.includes(k))
  ];
  // 至少保证有行号、原因列（后端无该键时仍占位，单元格为空）
  const keys = ordered.length > 0 ? ordered : ['row', 'reason'];
  return keys.map(key => ({
    title: FAIL_COL_LABELS[key] || key,
    dataIndex: key,
    key,
    ellipsis: key === 'reason',
    width: getFailColWidth(key),
    render: (val: unknown) => formatFailCell(val)
  }));
};

/**
 * 文件导入弹窗
 */
const FileImportModal: React.FC<IFileImportModalProps> = ({
  importReq,
  label,
  uploadProps = {} as IUploadProps,
  icon,
  type,
  onClick
}) => {
  // 文件上传标签ref
  const uploadRef = useRef<FileUpload2Fun>(undefined);
  const [visible, setVisible] = useState(false);
  // 轮询
  const {
    pollingProgress,
    setPollingProgress,
    importLoading,
    setImportLoading,
    setImportDisabled,
    importDisabled,
    scheduleRequest,
    batch,
    setBatch
  } = useScheduleRequest({});

  // 导入结束态：有 extraData 才展示汇总／失败明细，否则保持旧 UI
  const importExtra = useMemo(
    () => pickImportExtra(pollingProgress?.extraData),
    [pollingProgress?.extraData]
  );
  const ended = pollingProgress?.status === 3 || pollingProgress?.status === 4;
  const showImportResult = ended && !!importExtra;
  let failList: IFailRow[] | undefined;
  if (importExtra?.failList && importExtra.failList.length > 0) {
    failList = importExtra.failList;
  }
  const failColumns = useMemo(
    () => (failList ? buildFailColumns(failList) : []),
    [failList]
  );

  let modalWidth: string | number = '35%';
  if (showImportResult && failList) {
    modalWidth = '50%';
  }

  const resultSummary = useMemo(() => {
    if (!importExtra) {
      return null;
    }
    const { res, successCount, failList: list } = importExtra;
    const failCount = list?.length ?? 0;
    const hasSuccess = successCount !== undefined && successCount > 0;
    const hasFail = failCount > 0;

    if (res === 'partial' || (hasFail && hasSuccess)) {
      const successText = successCount === undefined ? '-' : String(successCount);
      return `部分成功：成功 ${successText}，失败 ${failCount}`;
    }
    if (res === 'fail' || (hasFail && !hasSuccess)) {
      if (successCount !== undefined) {
        return `导入失败：成功 ${successCount}，失败 ${failCount}`;
      }
      return `导入失败：失败 ${failCount} 条`;
    }
    if (successCount !== undefined) {
      return `成功 ${successCount} 条`;
    }
    return null;
  }, [importExtra]);

  // 开始导入
  const startSynchrony = async () => {
    // 开启导入loading
    setImportLoading(true);
    // 上传文件，拿到文件信息，本地上传和网络上传都会拿到文件信息，但是本地上传没有cosKey
    const files = await uploadRef.current?.startUpload();
    const dbFileId = AhAntdConfig.getDbFileId(files?.[0] as any) || '';
    setBatch(dbFileId);
    // 得到上传文件的dbFileId（支持通过 fieldMap.dbFileId 映射）
    const res: ICompatAsyncTaskScheduleVo = await importReq(dbFileId);
    scheduleRequest.run(res.redisKey);
  };

  return (
    <>
      <div>
        {type && icon ? (
          <Button
            type={type}
            icon={icon}
            onClick={() => {
              if (onClick) {
                const flag = onClick();
                if (!flag) {
                  return;
                }
              }
              setVisible(true);
            }}
          >
            {label}
          </Button>
        ) : (
          <Button
            onClick={() => {
              if (onClick) {
                const flag = onClick();
                if (!flag) {
                  return;
                }
              }
              setVisible(true);
            }}
          >
            {label}
          </Button>
        )}
      </div>
      <ModalForm
        title="数据导入确认"
        width={modalWidth}
        open={visible}
        onOpenChange={setVisible}
        submitter={{
          render: () => {
            return [
              <Button
                key="okBtn"
                onClick={() => {
                  scheduleRequest.cancel();
                  setVisible(false);
                  setImportLoading(false);
                }}
              >
                取消
              </Button>,
              <Button
                key="submit"
                type="primary"
                loading={importLoading}
                disabled={importDisabled}
                onClick={startSynchrony}
              >
                {importLoading ? '正在导入数据' : '开始导入数据'}
              </Button>
            ];
          }
        }}
      >
        <div style={{ height: 130, overflowY: 'auto' }}>
          <FileUpload
            fileSize={8048000}
            uploadRef={uploadRef}
            onChange={(fileList) => {
              setImportDisabled(fileList.length === 0);
              pollingProgress.progress = 0;
              pollingProgress.statusText = '未创建';
              setBatch('未创建');
              if (fileList.length === 0) {
                setImportLoading(false);
                // 取消轮询
                scheduleRequest.cancel();
              }
              setPollingProgress(pollingProgress);
            }}
            {...uploadProps}
            usage={uploadProps.usage || fileUpload2Usage.DATA_IMPORT}
          />
        </div>
        <div style={{ paddingTop: 15 }}>
          当前数据批次：
          <Paragraph copyable>{batch}</Paragraph>
        </div>
        <div style={{ paddingTop: 15 }}>
          当前导入进度：
          {pollingProgress.statusText}
          <Progress
            percent={Math.floor((pollingProgress.current / pollingProgress.count) * 10000) / 100}
            status="active"
          />
        </div>
        {/* 导入结果：复用 antd Table 内置分页，无 failList 不渲染 */}
        {showImportResult ? (
          <div style={{ paddingTop: 15 }}>
            {resultSummary ? (
              <div style={{ marginBottom: failList ? 8 : 0 }}>{resultSummary}</div>
            ) : null}
            {failList ? (
              <Table
                size="small"
                rowKey={(record, index) => String(record.row ?? record.id ?? index)}
                columns={failColumns}
                dataSource={failList}
                pagination={
                  failList.length > 10
                    ? {
                        pageSize: 10,
                        size: 'small',
                        showTotal: total => `共 ${total} 条`,
                        showSizeChanger: false
                      }
                    : false
                }
                scroll={{ y: 240 }}
              />
            ) : null}
          </div>
        ) : null}
      </ModalForm>
    </>
  );
};

export default FileImportModal;
