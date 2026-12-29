import { FileImageOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { docSuffix, exclSuffix, pdfSuffix, imageUtils, fileUtils } from '@allahjs/utils';
import type { IFileObjVoBase } from '@allahjs/utils';
import { Button, Image, Modal, Upload } from 'antd';
import type { RcFile } from 'antd/es/upload';
import type { UploadProps } from 'antd/lib/upload/Upload';
import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ahMessage as message } from '../utils/ahAppMessage';
import AhAntdConfig from '../utils/AhAntdConfig';
import { downloadImage } from '../utils/AhNetWork';
import type { IUploadProps } from '../../types';
import './index.less';
import IconFont from '../IconSelect/IconFont';

export const getVideoDuration = (file: any) => {
  if (file.type?.startsWith('video/')) {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      // 创建一个 URL 对象
      const fileURL = URL.createObjectURL(file.originFileObj);
      video.src = fileURL;

      video.addEventListener('loadedmetadata', () => {
        const duration = video.duration;
        resolve(Math.round(duration));
        URL.revokeObjectURL(fileURL);
      });
      video.addEventListener('error', () => {
        console.error('视频上传出错');
        return Promise.resolve(0);
      });
    });
  }
  return undefined;
};
export const getBase64 = (file: RcFile): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });

/**
 * 判断显示的图标
 * @param data
 * @param size
 */
export const attachFileSuffix = (data: string[], size = 18) => {
  const arr: React.ReactNode[] = [];

  new Set(data).forEach((item: string) => {
    if (docSuffix.includes(item)) {
      if (!arr.some((item: any) => item.props.type === 'icon-doc')) {
        arr.push(
          <IconFont key={item} type="icon-doc" style={{ fontSize: size, marginRight: 6 }} />
        );
      }
    } else if (pdfSuffix.includes(item)) {
      if (!arr.some((item: any) => item.props.type === 'icon-pdf')) {
        arr.push(
          <IconFont key={item} type="icon-pdf" style={{ fontSize: size, marginRight: 6 }} />
        );
      }
    } else if (exclSuffix.includes(item)) {
      if (!arr.some((item: any) => item.props.type === 'icon-xls')) {
        arr.push(
          <IconFont key={item} type="icon-xls" style={{ fontSize: size, marginRight: 6 }} />
        );
      }
    }
  });
  return arr;
};

// 根据文件的后缀名，返回对应的图标 - 如果是图片，就会显示预览
export const AhFileIcon: React.FC<{
  suffix: string;
  /**
   * 图标的大小
   */
  fontSize: number;
  /**
   * 实际的文件对象，如果这个文件没有被上传上去，就是这个
   */
  file: File;
  // 是否预览 - 如果是预览，就展示图片
  isPreview?: boolean;
  // 预览地址
  previewURL?: string;
}> = ({ suffix, file, fontSize = 18, isPreview, previewURL }) => {
  if (docSuffix.includes(suffix)) {
    return <IconFont type="icon-doc" style={{ fontSize, marginRight: 6 }} />;
  } else if (pdfSuffix.includes(suffix)) {
    return <IconFont type="icon-pdf" style={{ fontSize, marginRight: 6 }} />;
  } else if (exclSuffix.includes(suffix)) {
    return <IconFont type="icon-xls" style={{ fontSize, marginRight: 6 }} />;
  } else if (fileUtils.isImageFile(suffix)) {
    if (isPreview) {
      previewURL = previewURL || URL.createObjectURL(file);
      return <Image width={fontSize} src={previewURL} />;
    }
    return <FileImageOutlined style={{ fontSize, marginRight: 6 }} />;
  }
  return null;
};

const BuildUploadButton = ({
  boxType,
  selectText,
  disable
}: {
  boxType: UploadProps['listType'];
  selectText: string;
  disable: boolean | undefined;
}) => {
  if (disable) {
    return null;
  }
  if (boxType === 'picture' || boxType === 'text') {
    return (
      <div>
        <Button icon={<UploadOutlined />}>{selectText}</Button>
      </div>
    );
  }
  return (
    <div>
      <PlusOutlined />
      <div className="ant-upload-text">{selectText}</div>
    </div>
  );
};

const FileUpload: React.FC<IUploadProps> = props => {
  const {
    fileSize = 2048000,
    maxNum = 10,
    // 文件选择默认支持多选；如需单选可显式传入 multiple={false}
    multiple = true,
    selectText = '选择文件',
    listType = 'picture-card',
    value,
    disabled,
    onChange,
    uploadRef,
    style,
    onDownload,
    customUploadRender,
    uploadProps = {}
  } = props;

  const [fileList, setFileList] = useState<any[]>(value || []);
  const fileListRef = useRef<IFileObjVoBase[]>((value || []) as IFileObjVoBase[]);
  fileListRef.current = (props.uploadPendingOnly ? value ?? fileList : fileList) as IFileObjVoBase[];
  const noticedBatchRef = useRef<RcFile[] | null>(null);
  const preparedFiles = React.useRef(new Map<string, IFileObjVoBase>());

  const [previewVisible, setPreviewVisible] = useState(false);

  const [nowFile, setNowFile] = useState<IFileObjVoBase>();

  const updatePercent = (newFiles: IFileObjVoBase[]) => {
    setFileList([...newFiles]);
  };

  useEffect(() => {
    if (value) {
      setFileList(value);
    }
  }, [value]);

  useEffect(() => {
    const uploadConfig = AhAntdConfig.getUploadConfig();
    if (!props.fileKeyRequest && !uploadConfig.fileKeyRequest) {
      console.error('请定义fileKeyRequest方法');
    }
    if (!props.uploadRequest && !uploadConfig.uploadRequest) {
      console.error('请定义uploadRequest方法');
    }
  }, []);

  //用useImperativeHandle暴露一些外部ref能访问的属性
  useImperativeHandle(uploadRef, () => ({
    // 开始上传
    startUpload: async (relId?: string) => {
      const pendingOnly = props.uploadPendingOnly;
      const files: IFileObjVoBase[] = pendingOnly ? value ?? fileList : fileList;
      if (files.length === 0) {
        return [];
      }
      const uploadConfig = AhAntdConfig.getUploadConfig();
      const fileKeyRequest = props.fileKeyRequest || uploadConfig.fileKeyRequest;
      const uploadRequest = props.uploadRequest || uploadConfig.uploadRequest;
      const uploadLocalRequest = props.uploadLocalRequest || uploadConfig.uploadLocalRequest;
      // 这里可以加自己的逻辑哦
      console.log('开始上传');
      const uploadFiles = async (files: IFileObjVoBase[]) => {
        const processedFiles = [];
        for (const item of files) {
          const videoDuration = await getVideoDuration(item);
          const processedItem = {
            ...item,
            usage: props.usage,
            fileSize: item.size ?? item.fileSize ?? 0,
            fileType: props.fileType,
            busiType: props.busiType,
            busiScene: props.busiScene,
            bucket: props.bucket,
            permission: props.permission,
            videoDuration,
            relId
          } as IFileObjVoBase;
          processedFiles.push(processedItem);
        }
        return processedFiles;
      };
      // 获取cos的key
      const pending = pendingOnly
        ? files.filter(file => file.originFileObj && !file.oldFile && file.status !== 'success')
        : files;
      if (pendingOnly && pending.length === 0) {
        return files;
      }
      const unprepared = pendingOnly
        ? pending.filter(file => !preparedFiles.current.has(file.uid))
        : pending;
      if (!fileKeyRequest && unprepared.length > 0) {
        throw new Error('请定义 fileKeyRequest 方法');
      }
      const requested = unprepared.length ? await uploadFiles(unprepared) : [];
      const prepared = requested.length ? await fileKeyRequest!(requested) : [];
      if (pendingOnly) {
        if (prepared.length !== requested.length) {
          throw new Error('附件申请结果与待上传文件不一致');
        }
        requested.forEach((file, index) => {
          preparedFiles.current.set(file.uid, { ...file, ...prepared[index], uid: file.uid });
        });
      }
      const newFiles = pendingOnly
        ? files.map(file => preparedFiles.current.get(file.uid) ?? file)
        : prepared;
      const failedNames: string[] = [];
      // 逐个上传，单个失败不影响已经成功的文件
      for (let i = 0; i < newFiles.length; i++) {
        const file = newFiles[i];
        if (file.status === 'success' || (pendingOnly && (!file.originFileObj || file.oldFile))) {
          continue;
        }
        file.status = 'uploading';
        if (props.bucket) {
          file.bucket = props.bucket!;
        }
        updatePercent(newFiles);
        try {
          // 确保只对有originFileObj的文件执行上传
          if (file.originFileObj) {
            // 根据 bucket 值决定使用哪个上传方法
            if (file.bucket === 'database') {
              console.log('originFileObj', file);
              if (!uploadLocalRequest) {
                throw new Error('请定义 uploadLocalRequest 方法');
              }
              // 将File对象转换为FormData格式（最常用的上传格式）
              const formData = new FormData();
              // 添加其他文件元数据到FormData
              const dbFileIdKey = AhAntdConfig.getFieldMap().dbFileId || 'dbFileId';
              formData.append(dbFileIdKey, AhAntdConfig.getDbFileId(file as any) || '');
              formData.append('cosKey', file.cosKey || '');
              formData.append('fileName', file.name || '');
              formData.append('fileSize', String(file.size || 0));

              // 传递FormData和文件元数据
              await uploadLocalRequest({ formData, ...file }, (v: any) => {
                console.log('本地上传进度', v.percent);
                // 修改进度信息
                file.percent = v.percent * 100;
                updatePercent(newFiles);
              });
            } else {
              // 使用默认的上传方法
              await uploadRequest!(file as any, (v: any) => {
                console.log('上传进度', v.percent);
                // 修改进度信息
                file.percent = v.percent * 100;
                updatePercent(newFiles);
              });
            }
          }
          file.status = 'success';
          file.percent = 100;
          if (!String(file.name || '').startsWith('(已上传)')) {
            file.name = `(已上传)${file.name}`;
          }
        } catch (error) {
          console.error('文件上传失败', file.name, error);
          file.status = 'error';
          failedNames.push(file.name || '未命名文件');
        }
        updatePercent(newFiles);
      }
      setFileList(newFiles);
      onChange?.(newFiles as any);
      if (failedNames.length > 0) {
        message.error(`上传失败：${failedNames.join('、')}。已成功的文件已保留`);
        throw new Error(`上传失败：${failedNames.join('、')}`);
      }
      return newFiles;
    }
  }));

  const warnBatchSelection = (batchFiles: RcFile[]) => {
    if (noticedBatchRef.current === batchFiles) {
      return;
    }
    noticedBatchRef.current = batchFiles;
    const oversizedFiles = batchFiles.filter(item => (item.size || 0) > fileSize);
    const acceptableCount = batchFiles.length - oversizedFiles.length;
    const room = maxNum - fileListRef.current.length;
    if (oversizedFiles.length > 0) {
      const sizeLimit = fileSize / 1024 / 1000;
      const oversizedNames = oversizedFiles.map(item => item.name).join('、');
      message.warning(
        `有 ${oversizedFiles.length} 个文件超过 ${sizeLimit}M，已跳过：${oversizedNames}`
      );
    }
    if (acceptableCount === 0) {
      return;
    }
    if (room <= 0) {
      message.warning(`最多上传 ${maxNum} 个文件`);
      return;
    }
    if (acceptableCount > room) {
      message.warning(`最多上传 ${maxNum} 个文件，已忽略超出的 ${acceptableCount - room} 个`);
    }
  };

  const options: UploadProps = {
    onPreview: async file => {
      if (!file.url && !file.preview) {
        file.preview = await getBase64(file.originFileObj as RcFile);
      }
      setNowFile({
        fileSize: file.size || 0,
        oldFile: false,
        suffix: file.name?.split('.')?.pop(),
        ...file
      } as IFileObjVoBase);
      setPreviewVisible(true);
    },
    onRemove: file => {
      if (props.uploadPendingOnly) {
        const remainingFiles = (value ?? fileList).filter(item => item.uid !== file.uid);
        preparedFiles.current.delete(file.uid);
        setFileList(remainingFiles);
        onChange?.(remainingFiles);
        return false;
      }
      const index = fileList.indexOf(file as IFileObjVoBase);
      const newFileList = fileList.slice();
      newFileList.splice(index, 1);
      setFileList(newFileList);
    },
    beforeUpload: (file, batchFiles) => {
      console.log('file', file);
      const currentBatch = (batchFiles?.length ? batchFiles : [file]) as RcFile[];
      warnBatchSelection(currentBatch);
      if ((file.size || 0) > fileSize) {
        return Upload.LIST_IGNORE;
      }
      const room = maxNum - fileListRef.current.length;
      const acceptableFiles = currentBatch.filter(item => (item.size || 0) <= fileSize);
      const acceptIndex = acceptableFiles.findIndex(item => item.uid === file.uid);
      if (acceptIndex < 0 || acceptIndex >= room) {
        return Upload.LIST_IGNORE;
      }
      return false;
    },
    onChange: ({ fileList: newFileList, file }) => {
      file.percent = 0;
      file.status = 'done';
      setFileList([...(newFileList as IFileObjVoBase[])]);
      onChange?.(newFileList as IFileObjVoBase[]);
    },
    showUploadList: {
      showDownloadIcon: true,
      showRemoveIcon: true
    },
    onDownload: file => {
      if (file.url?.concat('http')) {
        if (onDownload) {
          onDownload(file);
        } else {
          downloadImage(file.url!, file.fileName!);
        }
      }
    },
    listType,
    multiple,
    maxCount: maxNum,
    fileList,
    disabled,
    ...uploadProps
  };

  if (customUploadRender) {
    return (
      <Upload {...options} accept={props.accept}>
        {customUploadRender(!!disabled, fileList)}
      </Upload>
    );
  }

  return (
    <div className="ah_upload" style={style}>
      <Upload {...options} accept={props.accept}>
        {fileList.length >= maxNum ? null : (
          <BuildUploadButton boxType={listType} selectText={selectText} disable={disabled} />
        )}
      </Upload>
      <div style={{ fontSize: 10, color: '#a6a6a6', marginTop: 10 }}>
        请确认上传的文件资料是非涉密文件资料
      </div>
      <Modal
        title={nowFile && nowFile.name}
        open={previewVisible}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
        width="60%"
        styles={{
          body: {
            overflowY: 'auto'
          }
        }}
      >
        {previewFile(nowFile, { height: '75vh' })}
      </Modal>
    </div>
  );
};

export default FileUpload;

// 预览的方法
export const previewFile = (file?: IFileObjVoBase, boxStyles?: any) => {
  const fileName = file?.fileName || file?.name || `未知文件.${file?.suffix}`;
  if (!file) {
    return null;
  }
  if (fileUtils.isImageFile(fileName)) {
    return <img alt="预览" style={{ width: '100%', height: '100%' }} src={file.preview} />;
  }
  if (file.suffix === 'pdf') {
    return (
      <div style={{ overflowY: 'scroll', height: '40vh', ...boxStyles }}>
        <iframe src={file.preview} width="100%" height="100%">
          此浏览器不支持PDF。请下载PDF以查看：
          <br />
          <a href={file.preview}>下载 PDF</a>
        </iframe>
      </div>
    );
  }
  return (
    <div>
      暂不支持预览此类型文件。请下载以查看：
      <div style={{ marginTop: '10px' }}>
        <a target="blank" href={file.preview} download={file.name}>
          {file.name}
        </a>
      </div>
    </div>
  );
};
