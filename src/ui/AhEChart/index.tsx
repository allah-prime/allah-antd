import { theme } from 'antd';
import * as echarts from 'echarts';
import React, { useEffect, useRef } from 'react';

export interface IAhEChartProps {
  option: echarts.EChartsOption;
  height?: number | string;
  className?: string;
}

const AhEChart = ({ option, height = 280, className }: IAhEChartProps) => {
  const { token } = theme.useToken();
  const nodeRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const dark = token.colorBgContainer !== '#ffffff';

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) {
      return undefined;
    }
    const chart = echarts.init(node, dark ? 'dark' : undefined);
    chartRef.current = chart;
    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, [dark]);

  useEffect(() => {
    chartRef.current?.setOption(option, true);
  }, [option]);

  return <div ref={nodeRef} className={className} style={{ width: '100%', height }} />;
};

export default AhEChart;
