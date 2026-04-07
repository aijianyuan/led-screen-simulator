import { toPng } from 'html-to-image';
import type { Cabinet } from '@/types';

// ─── 效果图导出 ───────────────────────────────────────────────────────────────

export async function exportCanvasAsPng(filename?: string): Promise<void> {
  const el = document.querySelector('[data-export-canvas]') as HTMLElement | null;
  if (!el) throw new Error('Canvas element not found');

  const dataUrl = await toPng(el, {
    backgroundColor: '#0a1628',
    pixelRatio: 2,
    // 过滤掉框选框、控制按钮等 UI 辅助元素
    filter: (node) => {
      if (node instanceof HTMLElement) {
        // 排除控制栏按钮
        if (node.dataset.exportExclude === 'true') return false;
      }
      return true;
    },
  });

  const link = document.createElement('a');
  link.download = filename || `led-screen-${new Date().toISOString().split('T')[0]}.png`;
  link.href = dataUrl;
  link.click();
}

// ─── 物料清单（BOM）导出 ──────────────────────────────────────────────────────

interface BomRow {
  model: string;
  pixelPitch: string;
  dimensions: string;
  count: number;
  powerPerUnit: number;
  totalPower: number;
  resolutionPerUnit: string;
}

export function downloadBomCsv(cabinets: Cabinet[], filename?: string): void {
  if (cabinets.length === 0) {
    alert('画布上没有箱体，无法生成物料清单。');
    return;
  }

  // 按 definitionId（或 model+尺寸 兜底）分组
  const groups = new Map<string, BomRow>();

  for (const c of cabinets) {
    const key = c.definitionId || `${c.model}-${c.dimensions.width}x${c.dimensions.height}`;
    const existing = groups.get(key);
    if (existing) {
      existing.count++;
      existing.totalPower += c.power || 0;
    } else {
      const resW = c.resolution?.width || 0;
      const resH = c.resolution?.height || 0;
      groups.set(key, {
        model: c.model || 'Unknown',
        pixelPitch: c.pixelPitch || '-',
        dimensions: `${c.dimensions.width}x${c.dimensions.height}mm`,
        count: 1,
        powerPerUnit: c.power || 0,
        totalPower: c.power || 0,
        resolutionPerUnit: resW && resH ? `${resW}x${resH}px` : '-',
      });
    }
  }

  const rows = Array.from(groups.values());
  const totalCabinets = rows.reduce((s, r) => s + r.count, 0);
  const totalPowerW = rows.reduce((s, r) => s + r.totalPower, 0);
  const totalPowerKW = (totalPowerW / 1000).toFixed(2);

  const escapeCell = (v: string | number) => {
    const s = String(v);
    // CSV 字段含逗号/引号时需要加双引号包裹
    return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const headers = ['型号', '点距', '尺寸', '数量', '单体功耗(W)', '总功耗(W)', '单体分辨率'];
  const csvRows: string[] = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) =>
      [r.model, r.pixelPitch, r.dimensions, r.count, r.powerPerUnit, r.totalPower, r.resolutionPerUnit]
        .map(escapeCell)
        .join(','),
    ),
    '',
    `总计,,,${totalCabinets},,${totalPowerW}W (${totalPowerKW}kW),`,
  ];

  // UTF-8 BOM，确保 Excel 正确识别中文
  const csv = '\uFEFF' + csvRows.join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `led-bom-${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
