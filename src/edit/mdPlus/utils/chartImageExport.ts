/** 将容器内的 Canvas 或 SVG 图表导出为 PNG（SVG 转 PNG 失败时回退 SVG） */
export function exportChartImage(container: HTMLElement | null, title: string): void {
  if (!container) {
    return;
  }
  const safeName = (title || 'chart').replace(/[\\/:*?"<>|]/g, '_');

  const canvas = container.querySelector('canvas');
  if (canvas) {
    const anchor = document.createElement('a');
    anchor.href = canvas.toDataURL('image/png');
    anchor.download = `${safeName}.png`;
    anchor.click();
    return;
  }

  const svg = container.querySelector('svg');
  if (!svg) {
    return;
  }

  const rect = svg.getBoundingClientRect();
  const width = Math.max(Math.round(rect.width) || 640, 1);
  const height = Math.max(Math.round(rect.height) || 360, 1);
  const serialized = new XMLSerializer().serializeToString(svg);
  const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = width * 2;
      offscreen.height = height * 2;
      const ctx = offscreen.getContext('2d');
      if (!ctx) {
        throw new Error('canvas context unavailable');
      }
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0, width, height);
      const anchor = document.createElement('a');
      anchor.href = offscreen.toDataURL('image/png');
      anchor.download = `${safeName}.png`;
      anchor.click();
      URL.revokeObjectURL(svgUrl);
    } catch {
      const anchor = document.createElement('a');
      anchor.href = svgUrl;
      anchor.download = `${safeName}.svg`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(svgUrl), 1000);
    }
  };
  img.onerror = () => {
    const anchor = document.createElement('a');
    anchor.href = svgUrl;
    anchor.download = `${safeName}.svg`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(svgUrl), 1000);
  };
  img.src = svgUrl;
}
