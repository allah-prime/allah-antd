import { mockFileUploader, mockImgUploader } from '@allahjs/tiptap';
import { fileUpload2Usage } from '@allahjs/utils';
import { Card, Flex, Typography } from 'antd';
import 'katex/dist/katex.min.css';
import React, { useMemo, useState } from 'react';
import AhEditor, { type IAhEditorEditMode } from '../index';

const RELEASE_NOTE_SAMPLE_MD = `# 随办随记 v1.0.6 技术更新说明（前后端联动）

> [!IMPORTANT]
> 本次发布无破坏性变更（Breaking Changes）：旧版客户端不传 \`sceneType\` 默认回落 \`general\` 与默认分析应用 \`1993503093440585729\`；未接入 \`pause\` 信令仍兼容原 \`end\` 流程；未绑定知识点词条时不透传 \`hotword_list\` 且分析 Prompt 字节不变。

\`\`\`ui-card
{"type":"metric-cards","title":"73 条生产样本离线回放实测（优化后 vs 优化前）","subtitle":"样本总长 8,674.8 秒，TokenHub hy-asr-3.0 零报错","items":[{"label":"15s 硬切段数","value":"5","unit":"段","delta":"-98.5%","trend":"up","note":"优化前 341 段"},{"label":"过滤误伤句数","value":"49","unit":"句","delta":"-66.0%","trend":"up","note":"优化前 144 句"},{"label":"累计处理耗时","value":"880.3","unit":"秒","delta":"-22.0%","trend":"up","note":"优化前 1,129.0 秒"}]}
\`\`\`

### 智能体知识点热词与术语双层联动链路

\`\`\`mermaid
flowchart LR
  A["运营端 llm_app/detail 知识点"] --> B["theling_robot.llm_app_map & assist_lexicon"]
  B --> C["AudioAnalysisService 300s 内存缓存"]
  C --> D["TokenHubHyAsrProvider hotword_list"]
  C --> E["build_audio_analysis_prompt 专属术语参考"]
\`\`\`

### 模块变更清单

| 模块 / 仓 | 核心变更 | 关键标识与配置 |
| --- | --- | --- |
| \`@theling/api-service\` | 升级至 \`0.4.987\`，新增声纹认领/查询/删除及场景参数 | \`JyydLlmService.claimSpeakerVoiceprint\` / \`listVoiceprintProfiles\` / \`deleteVoiceprintProfile\` / \`sceneType\` |
| \`jyyd-uniapp\` | WS 协议拆分 \`pause\`/\`end\` 累加全局偏移；分说话人流、速览、时间戳跳播与声纹认领；App 端硬件 AEC/NS/AGC | \`useRealtimeAudioAsr.ts\`、\`RecordPopup\`、\`AudioNoteIngPopup\`、\`noteDetail\`、\`PcmCapture.kt/.swift\` |
| \`jyfw-llm-service\`（ASR） | 默认切换 \`tokenhub-hy-asr\`（\`hy-asr-3.0\`）+ \`DashScopeFunAsrProvider\` 兜底；自适应底噪门控 VAD + 软切/谷底切分；\`stop()\` 动态超时 | \`asr_provider.py\`：\`snr_enter_ratio=1.85\`、\`snr_exit_ratio=1.35\`、\`min_voiced_ms=200\`、\`soft_segment_ms=20000\`、\`max_segment_ms=35000\` |
| \`jyfw-llm-service\`（过滤与词表） | 重复过滤排除数字并按占比判定；按 \`noise_floor\` 信噪比放行轻声语音；复用 \`llm_app\` 知识点同步驱动 \`hotword_list\` 与分析术语块 | \`audio_signal_util.py\`、\`AudioAnalysisService.py\`、\`api_jyyd.py\`（\`/cross/realtime_analyze_audio\` 可选 \`sceneType\`） |

### 新增接口与 DDL

- **新增 REST 接口**：\`POST /jyfw-llm-service/api/jyyd/voiceprint/claim\`、\`GET /jyfw-llm-service/api/jyyd/voiceprint/profiles\`、\`DELETE /jyfw-llm-service/api/jyyd/voiceprint/profiles/{profile_id}\`。
- **DDL / 数据迁移**：\`theling_robot\` 库新增个人声纹档案表 \`llm_voiceprint_profile\`（生产与测试库均已建表，无需存量回填）；知识点词条复用既有 \`llm_app_map\` + \`assist_lexicon\`，无新增 DDL。

### 运维配置、验证与回滚

- **专属词维护**：在运营端 \`application/LlmService/llm_app/detail\` 打开 \`1993503093440585729\`（\`语音识别分析智能体-笔记\`）或字典 \`audio_analysis_scene_app\` 映射的场景智能体，在「知识点」卡片绑定词条即可，最长 5 分钟自动生效（\`hotword_list\` 自动过滤含 \`|\`、\`,\` 及超 15 字 / 30 UTF-8 字节词条，上限 128 词；分析 Prompt 术语块上限 60 词）。
- **验证入口**：\`GET /jyfw-llm-service/api/jyyd/voiceprint/profiles\` 返回 \`code=0\`；实时录音 WS 建连默认走 \`tokenhub-hy-asr\`。
- **回滚方式**：WS 请求参数传 \`asr_model=dashscope-fun-asr\` 可立即切回备引擎；移除对应 \`llm_app\` 知识点绑定即可停用热词透传。

> [!NOTE]
> App 端原生采集前处理（Android \`PcmCapture.kt\` / iOS \`PcmCapture.swift\`）需后续重新打 App 包生效；H5 端本次已直接生效。`;

const SOURCE_MODES: IAhEditorEditMode[] = ['source', 'split', 'preview', 'rich'];

const SourceModeDemo: React.FC = () => {
  const [value, setValue] = useState<string>(RELEASE_NOTE_SAMPLE_MD);
  const [standaloneValue, setStandaloneValue] = useState<string>('# 独立纯源码模式\n\n> [!TIP]\n> 无顶部切换栏。\n');
  const mdPlusConfig = useMemo(() => ({ monacoSourceModal: true }), []);

  return (
    <Flex vertical gap={16}>
      <Card size="small" title="源码 / 分栏 / 预览 / 富文本切换（md-plus）" data-testid="source-demo-main">
        <AhEditor
          usage={fileUpload2Usage.NORMAL}
          permission="public"
          mode="md"
          renderMode="block"
          value={value}
          onChange={(next) => setValue(typeof next === 'string' ? next : '')}
          mdPlus={mdPlusConfig}
          allowSourceMode={SOURCE_MODES}
          defaultEditMode="source"
          height={420}
          editorOpt={{
            showOutline: false,
            imageUploader: mockImgUploader,
            fileUploader: mockFileUploader
          }}
        />
      </Card>

      <Card size="small" title="独立纯源码模式（仅传 editMode=&quot;source&quot;）" data-testid="source-demo-standalone">
        <AhEditor
          usage={fileUpload2Usage.NORMAL}
          permission="public"
          mode="md"
          editMode="source"
          value={standaloneValue}
          onChange={(next) => setStandaloneValue(typeof next === 'string' ? next : '')}
          height={180}
        />
      </Card>

      <Card size="small" title="Markdown 源码输出观测">
        <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
          切换到「预览」或「分栏」时不会改写原始 Markdown 源码。
        </Typography.Paragraph>
        <pre
          data-testid="source-demo-markdown-output"
          style={{
            margin: 0,
            maxHeight: 280,
            overflow: 'auto',
            whiteSpace: 'pre-wrap'
          }}
        >
          {value}
        </pre>
      </Card>
    </Flex>
  );
};

export default SourceModeDemo;
