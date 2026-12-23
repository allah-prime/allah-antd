import { mockFileUploader, mockImgUploader } from '@allahjs/tiptap';
import { fileUpload2Usage } from '@allahjs/utils';
import { Button, Card, Flex, Segmented, Space, Tag, Typography } from 'antd';
import 'katex/dist/katex.min.css';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import AhEditor, { type IAhEditorRenderMode } from '../index';

const FULL_SAMPLE_MD = `# md-plus 富文本综合看板

> [!NOTE]
> 统计周期：2026-12-15 至 2026-12-21｜口径：全量有效记录。

> [!TIP]
> 支持点击右上角编辑源码弹窗修改任意图表、受控卡片与沙箱小工具。

> [!IMPORTANT]
> 本演示覆盖 vis-chart、5 类 ui-card、widget-html、mermaid、infographic、Callout 与 LaTeX。

> [!WARNING]
> 链接安全白名单仅允许站内相对路径与 #锚点，自动拦截 /api/... 与 javascript:。

> [!CAUTION]
> 沙箱小工具严格运行在 sandbox="allow-scripts" 隔离 iframe 中，严禁 allow-same-origin。

行内公式示例：$E = mc^2$，块级公式如下：

$$
\\mathrm{SLA} = \\frac{N_{\\text{ok}}}{N_{\\text{total}}} \\times 100\\%
$$

\`\`\`vis-chart
{"type":"column","title":"近 6 个月调用量趋势","data":[{"category":"2026-07","value":1280},{"category":"2026-08","value":1560},{"category":"2026-09","value":1420},{"category":"2026-10","value":1890},{"category":"2026-11","value":2140},{"category":"2026-12","value":2480}],"_meta":{"unit":"次","subtitle":"支持柱/折/面积快切","sourcePath":"/edit/ah-editor","drilldownPrompt":"请进一步分析 {label} 的详细构成与变化原因","rawRows":[{"月份":"2026-07","调用次数":1280},{"月份":"2026-08","调用次数":1560},{"月份":"2026-09","调用次数":1420},{"月份":"2026-10","调用次数":1890},{"月份":"2026-11","调用次数":2140},{"月份":"2026-12","调用次数":2480}]}}
\`\`\`

\`\`\`ui-card
{"type":"metric-cards","title":"核心指标概览","subtitle":"示例数据","sourcePath":"/api/secret","items":[{"label":"总调用次数","value":"10,770","unit":"次","delta":"+15.9%","trend":"up","note":"较上月","href":"/edit/ah-editor"},{"label":"同比增速","value":"24.6","unit":"%","delta":"↑ 12.0%","trend":"up","note":"自带箭头不重复图标","href":"javascript:alert(1)"},{"label":"异常率","value":"0.3%","delta":"-0.1%","trend":"down","note":"保持低位","href":"/api/debug"}]}
\`\`\`

\`\`\`ui-card
{"type":"interactive-table","title":"明细排行","columns":[{"key":"rank","title":"排名","isNumeric":true},{"key":"name","title":"业务主题"},{"key":"count","title":"调用次数","isNumeric":true},{"key":"share","title":"占比"}],"rows":[{"rank":1,"name":"主题 A","count":3240,"share":"30.1%","_href":"/edit/ah-editor"},{"rank":2,"name":"主题 B","count":2610,"share":"24.2%","_href":"/api/internal"},{"rank":3,"name":"主题 C","count":1890,"share":"17.5%","_href":"javascript:alert(1)"}],"rowAction":{"label":"追问","askTemplate":"请分析 {name} 的详细指标"}}
\`\`\`

\`\`\`ui-card
{"type":"document-card","title":"分析报告快照","docNo":"RPT-202612-001","status":"已就绪","statusTone":"success","progress":100,"fields":[{"label":"统计周期","value":"2026-12-15 至 2026-12-21"},{"label":"口径说明","value":"全量有效记录"}],"actions":[{"label":"复制摘要","kind":"copy","text":"分析报告 RPT-202612-001 已就绪"},{"label":"深挖异常项","kind":"ask","primary":true,"prompt":"请深挖本期异常波动项"}]}
\`\`\`

\`\`\`ui-card
{"type":"action-form","title":"调整分析参数","description":"提交后按新条件发起追问","submitLabel":"按条件重算","fields":[{"name":"period","label":"统计周期","type":"select","options":["近7天","近30天","本季度"],"defaultValue":"近30天"},{"name":"topN","label":"展示数量","type":"slider","min":5,"max":20,"step":5,"defaultValue":10,"unit":"项"}],"promptTemplate":"请按 {period} 重新统计 Top {topN} 指标"}
\`\`\`

\`\`\`ui-card
{"type":"quick-actions","title":"下一步建议","actions":[{"label":"按维度拆解","kind":"ask","primary":true,"prompt":"请按核心维度继续拆解"},{"label":"安全跳转","kind":"navigate","href":"/edit/ah-editor"},{"label":"拦截API链接","kind":"navigate","href":"/api/blocked"},{"label":"拦截JS协议","kind":"navigate","href":"javascript:alert(1)"}]}
\`\`\`

\`\`\`widget-html
<title>月增幅快速试算器</title>
<style>
  .box { border: 1px solid #f0f0f0; border-radius: 8px; padding: 12px; background: #fff; }
  .row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 14px; }
  .val { font-size: 18px; font-weight: 600; color: #1677ff; font-variant-numeric: tabular-nums; }
  .btn { margin-top: 8px; margin-right: 8px; padding: 4px 12px; border: 1px solid #d9d9d9; border-radius: 6px; background: #fff; font-size: 12px; cursor: pointer; }
  .btn-primary { border-color: #1677ff; background: #1677ff; color: #fff; }
  .extra { display: none; margin-top: 12px; padding: 16px; background: #fafafa; border-radius: 6px; }
</style>
<div class="box">
  <div class="row"><span>预期增幅：<strong id="pct">+10%</strong></span><span class="val" id="out">2,728 次</span></div>
  <input id="range" type="range" min="-20" max="50" step="5" value="10" style="width: 100%;" />
  <div>
    <button id="ask" class="btn btn-primary" type="button">按此结果追问</button>
    <button id="toggle" class="btn" type="button">展开说明</button>
  </div>
  <div id="extra" class="extra">展开后的动态高度内容区域，验证 ResizeObserver 高度自动同步。</div>
</div>
<script>
  var base = 2480;
  var range = document.getElementById('range');
  var pct = document.getElementById('pct');
  var out = document.getElementById('out');
  var extra = document.getElementById('extra');
  function update() {
    var v = Number(range.value);
    pct.textContent = (v >= 0 ? '+' : '') + v + '%';
    out.textContent = Math.round(base * (1 + v / 100)).toLocaleString('zh-CN') + ' 次';
  }
  range.addEventListener('input', update);
  document.getElementById('ask').addEventListener('click', function () {
    window.aiWidget.ask('若月增幅为 ' + pct.textContent + '（预测 ' + out.textContent + '），请给出资源配置建议');
  });
  document.getElementById('toggle').addEventListener('click', function () {
    extra.style.display = extra.style.display === 'block' ? 'none' : 'block';
  });
  update();
</script>
\`\`\`

\`\`\`mermaid
graph TD
  A["用户提问"] --> B["知识检索"]
  B --> C["生成回答"]
\`\`\`

\`\`\`infographic
infographic sequence-pyramid-simple
data
  title 数字化能力层级
  desc 从基础设施到智能运营的进阶路径
  items
    - label 智能运营
      desc 数据驱动与自动化协同
    - label 数据整合
      desc 打通孤岛建立统一口径
    - label 基础设施
      desc 稳定算力与网络底座
themeConfig
  palette antv
\`\`\`
`;

const ALL_14_CHARTS_MD = `# 14 种 vis-chart 图型全集

\`\`\`vis-chart
{"type":"column","group":true,"title":"1. 分组柱状图（column）","data":[{"category":"Q1","group":"Web 端","value":320},{"category":"Q1","group":"移动端","value":210},{"category":"Q2","group":"Web 端","value":380},{"category":"Q2","group":"移动端","value":290}]}
\`\`\`

\`\`\`vis-chart
{"type":"bar","title":"2. 横向条形图（bar）","data":[{"category":"主题 C","value":1120},{"category":"主题 B","value":1460},{"category":"主题 A","value":2340}]}
\`\`\`

\`\`\`vis-chart
{"type":"line","title":"3. 折线图（line）","data":[{"time":"10月","value":1.8},{"time":"11月","value":1.5},{"time":"12月","value":1.3}]}
\`\`\`

\`\`\`vis-chart
{"type":"area","stack":true,"title":"4. 堆叠面积图（area）","data":[{"time":"10月","group":"问答","value":620},{"time":"10月","group":"分析","value":250},{"time":"11月","group":"问答","value":710},{"time":"11月","group":"分析","value":360},{"time":"12月","group":"问答","value":860},{"time":"12月","group":"分析","value":440}]}
\`\`\`

\`\`\`vis-chart
{"type":"dual-axes","title":"5. 双轴图（dual-axes）","categories":["10月","11月","12月"],"series":[{"type":"column","data":[1280,1560,1890],"axisYTitle":"请求量"},{"type":"line","data":[4.2,4.5,4.8],"axisYTitle":"满意度"}],"_meta":{"rawRows":[{"月份":"10月","请求量":1280,"满意度":4.2},{"月份":"11月","请求量":1560,"满意度":4.5},{"月份":"12月","请求量":1890,"满意度":4.8}]}}
\`\`\`

\`\`\`vis-chart
{"type":"pie","title":"6. 环形图（pie）","innerRadius":0.55,"data":[{"category":"咨询","value":42},{"category":"办理","value":28},{"category":"查询","value":19},{"category":"其他","value":11}]}
\`\`\`

\`\`\`vis-chart
{"type":"funnel","title":"7. 转化漏斗图（funnel）","data":[{"category":"进入会话","value":5200},{"category":"明确意图","value":3840},{"category":"完成提交","value":980}]}
\`\`\`

\`\`\`vis-chart
{"type":"radar","title":"8. 雷达图（radar）","data":[{"name":"准确率","group":"当前","value":92},{"name":"速度","group":"当前","value":86},{"name":"覆盖度","group":"当前","value":88},{"name":"易用性","group":"当前","value":90},{"name":"准确率","group":"基线","value":78},{"name":"速度","group":"基线","value":75},{"name":"覆盖度","group":"基线","value":70},{"name":"易用性","group":"基线","value":76}]}
\`\`\`

\`\`\`vis-chart
{"type":"scatter","title":"9. 散点图（scatter）","axisXTitle":"耗时","axisYTitle":"评分","data":[{"x":0.8,"y":4.9,"group":"快捷"},{"x":1.9,"y":4.5,"group":"深度"},{"x":3.8,"y":3.8,"group":"报告"}]}
\`\`\`

\`\`\`vis-chart
{"type":"treemap","title":"10. 矩形树图（treemap）","data":[{"name":"政策","value":420,"children":[{"name":"通用","value":240},{"name":"专项","value":180}]},{"name":"手册","value":310,"children":[{"name":"流程","value":190},{"name":"FAQ","value":120}]}],"_meta":{"rawRows":[{"分类":"政策","文档数":420},{"分类":"手册","文档数":310}]}}
\`\`\`

\`\`\`vis-chart
{"type":"sankey","title":"11. 桑基图（sankey）","data":[{"source":"咨询入口","target":"规则问答","value":2100},{"source":"咨询入口","target":"数据报表","value":900},{"source":"规则问答","target":"直接解决","value":1780},{"source":"数据报表","target":"直接解决","value":820}]}
\`\`\`

\`\`\`vis-chart
{"type":"waterfall","title":"12. 瀑布图（waterfall）","data":[{"category":"月初","value":1200},{"category":"拉新","value":460},{"category":"流失","value":-180},{"category":"月末","isTotal":true}]}
\`\`\`

\`\`\`vis-chart
{"type":"liquid","title":"13. 水波图（liquid）","percent":0.92,"shape":"circle","_meta":{"rawRows":[{"指标":"SLA 达标率","当前值":"92.0%"}]}}
\`\`\`

\`\`\`vis-chart
{"type":"word-cloud","title":"14. 词云图（word-cloud）","data":[{"text":"办理流程","value":96},{"text":"材料清单","value":88},{"text":"统计报表","value":82},{"text":"图表导出","value":52},{"text":"知识检索","value":48}]}
\`\`\`

\`\`\`vis
vis line
data
  - time 2024
    value 100
  - time 2025
    value 140
  - time 2026
    value 180
\`\`\`
`;

const MALFORMED_MD = `# 畸形 JSON 容错与降级示例

\`\`\`vis-chart
{ "type": "column", "title": "损坏的图表 JSON", broken
\`\`\`

\`\`\`ui-card
{ "type": "metric-cards", "items": [
\`\`\`
`;

const SSE_STEP_1 = `# 流式输出实时演示

> [!NOTE]
> 第一阶段：首张图表已完整闭合。

\`\`\`vis-chart
{"type":"column","title":"SSE 首张完成图表","data":[{"category":"10月","value":1200},{"category":"11月","value":1560},{"category":"12月","value":1890}]}
\`\`\`
`;

const SSE_STEP_2 = `${SSE_STEP_1}
\`\`\`vis-chart
{"type":"pie","title":"SSE 第二张生成中图表","data":[{"category":"A","value":40`;

const SSE_STEP_3 = `${SSE_STEP_1}
\`\`\`vis-chart
{"type":"pie","title":"SSE 第二张完成图表","data":[{"category":"A","value":40},{"category":"B","value":60}]}
\`\`\`

流式生成已完成，编辑器已恢复可编辑。
`;

type PresetKey = 'full' | 'charts' | 'malformed';

const PRESET_MAP: Record<PresetKey, string> = {
  full: FULL_SAMPLE_MD,
  charts: ALL_14_CHARTS_MD,
  malformed: MALFORMED_MD
};

const MdPlusDemo: React.FC = () => {
  const [preset, setPreset] = useState<PresetKey>('full');
  const [renderMode, setRenderMode] = useState<IAhEditorRenderMode>('block');
  const [preview, setPreview] = useState(false);
  const [value, setValue] = useState<string>(FULL_SAMPLE_MD);
  const [streaming, setStreaming] = useState(false);
  const [lastAsk, setLastAsk] = useState<string>('（暂无）');
  const [lastNavigate, setLastNavigate] = useState<string>('（暂无）');
  const streamTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== undefined) {
        window.clearInterval(streamTimerRef.current);
      }
    };
  }, []);

  const stopAutoStream = () => {
    if (streamTimerRef.current !== undefined) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = undefined;
    }
  };

  const handlePresetChange = (next: PresetKey) => {
    stopAutoStream();
    setStreaming(false);
    setPreset(next);
    setValue(PRESET_MAP[next]);
  };

  const handleAutoSse = () => {
    stopAutoStream();
    setPreview(false);
    setStreaming(true);
    let cursor = 0;
    const target = SSE_STEP_3;
    const chunkSize = 18;
    setValue(target.slice(0, chunkSize));
    streamTimerRef.current = window.setInterval(() => {
      cursor += chunkSize;
      if (cursor >= target.length) {
        stopAutoStream();
        setValue(target);
        setStreaming(false);
        return;
      }
      setValue(target.slice(0, cursor));
    }, 60);
  };

  const mdPlusConfig = useMemo(
    () => ({
      onAsk: (question: string) => setLastAsk(question),
      onNavigate: (href: string) => setLastNavigate(href)
    }),
    []
  );

  return (
    <Flex vertical gap={16}>
      <Card size="small">
        <Flex align="center" justify="space-between" wrap="wrap" gap={8}>
          <Space size={8} wrap>
            <Segmented
              value={preset}
              onChange={(val) => handlePresetChange(val as PresetKey)}
              options={[
                { label: '综合看板', value: 'full' },
                { label: '14 种图型', value: 'charts' },
                { label: '畸形容错', value: 'malformed' }
              ]}
            />
            <Segmented
              value={renderMode}
              onChange={(val) => setRenderMode(val as IAhEditorRenderMode)}
              options={[
                { label: 'block 块编辑', value: 'block' },
                { label: 'normal 普通', value: 'normal' }
              ]}
            />
            <Button onClick={() => setPreview((v) => !v)}>
              {preview ? '切回编辑' : '切到预览'}
            </Button>
          </Space>
          <Space size={8} wrap>
            <Button
              type="primary"
              data-testid="demo-sse-auto"
              onClick={handleAutoSse}
            >
              自动 SSE 流式
            </Button>
            <Button
              data-testid="demo-sse-step-1"
              onClick={() => {
                stopAutoStream();
                setPreview(false);
                setStreaming(true);
                setValue(SSE_STEP_1);
              }}
            >
              SSE 步1：首图完成
            </Button>
            <Button
              data-testid="demo-sse-step-2"
              onClick={() => {
                stopAutoStream();
                setStreaming(true);
                setValue(SSE_STEP_2);
              }}
            >
              SSE 步2：未闭合围栏
            </Button>
            <Button
              data-testid="demo-sse-step-3"
              onClick={() => {
                stopAutoStream();
                setValue(SSE_STEP_3);
                setStreaming(false);
              }}
            >
              SSE 步3：闭合结束
            </Button>
            {streaming ? <Tag color="processing">流式生成中</Tag> : null}
          </Space>
        </Flex>
      </Card>

      <AhEditor
        usage={fileUpload2Usage.NORMAL}
        permission="public"
        mode="md"
        renderMode={renderMode}
        value={value}
        onChange={(next) => setValue(String(next ?? ''))}
        preview={preview}
        streaming={streaming}
        mdPlus={mdPlusConfig}
        height="auto"
        editorOpt={{
          imageUploader: mockImgUploader,
          fileUploader: mockFileUploader
        }}
      />

      <Card size="small" title="事件与 Markdown 输出观测">
        <Flex vertical gap={8}>
          <div>
            <Typography.Text strong>最近追问（onAsk）：</Typography.Text>
            <Typography.Text data-testid="demo-last-ask">{lastAsk}</Typography.Text>
          </div>
          <div>
            <Typography.Text strong>最近导航（onNavigate）：</Typography.Text>
            <Typography.Text data-testid="demo-last-navigate">{lastNavigate}</Typography.Text>
          </div>
          <pre
            data-testid="demo-markdown-output"
            style={{
              margin: 0,
              maxHeight: 240,
              overflow: 'auto',
              whiteSpace: 'pre-wrap'
            }}
          >
            {value}
          </pre>
        </Flex>
      </Card>
    </Flex>
  );
};

export default MdPlusDemo;
