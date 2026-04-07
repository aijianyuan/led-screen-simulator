import type { Cabinet, Group } from '@/types/cabinet.types';

// 可序列化的项目数据格式
export interface SerializableProject {
  version: string;
  createdAt: string;
  cabinets: Cabinet[];
  groups: Array<{
    id: string;
    cabinetIds: string[];
    name: string;
  }>;
  zoom: number;
  panOffset: { x: number; y: number };
}

const CURRENT_VERSION = '1.0.0';

/**
 * 将画布状态序列化为可保存的格式
 */
export function serializeProject(
  cabinets: Cabinet[],
  groups: Map<string, Group>,
  zoom: number,
  panOffset: { x: number; y: number }
): SerializableProject {
  return {
    version: CURRENT_VERSION,
    createdAt: new Date().toISOString(),
    cabinets: cabinets.map(c => ({ ...c })),
    groups: Array.from(groups.values()).map(g => ({
      id: g.id,
      cabinetIds: [...g.cabinetIds],
      name: g.name,
    })),
    zoom,
    panOffset: { ...panOffset },
  };
}

/**
 * 从序列化数据还原画布状态
 */
export function deserializeProject(data: SerializableProject): {
  cabinets: Cabinet[];
  groups: Map<string, Group>;
  zoom: number;
  panOffset: { x: number; y: number };
} {
  // 处理版本兼容性（未来扩展）
  if (data.version !== CURRENT_VERSION) {
    console.warn(`Project version mismatch: ${data.version} vs ${CURRENT_VERSION}`);
  }

  const groups = new Map<string, Group>();
  data.groups.forEach(g => {
    groups.set(g.id, {
      id: g.id,
      cabinetIds: [...g.cabinetIds],
      name: g.name,
    });
  });

  return {
    cabinets: data.cabinets.map(c => ({ ...c })),
    groups,
    zoom: data.zoom ?? 1,
    panOffset: data.panOffset ?? { x: 0, y: 0 },
  };
}

/**
 * 将项目数据转换为 JSON 字符串
 */
export function projectToJSON(project: SerializableProject): string {
  return JSON.stringify(project, null, 2);
}

/**
 * 从 JSON 字符串解析项目数据
 */
export function projectFromJSON(json: string): SerializableProject {
  return JSON.parse(json) as SerializableProject;
}

/**
 * 将项目数据压缩为 base64 字符串（用于分享链接）
 */
export function projectToBase64(project: SerializableProject): string {
  const json = JSON.stringify(project);
  // 使用 encodeURIComponent 和 btoa 进行 base64 编码
  try {
    return btoa(encodeURIComponent(json));
  } catch {
    // 如果字符串太大，可能需要分块处理
    return btoa(json);
  }
}

/**
 * 从 base64 字符串解析项目数据
 */
export function projectFromBase64(base64: string): SerializableProject {
  try {
    const json = decodeURIComponent(atob(base64));
    return JSON.parse(json) as SerializableProject;
  } catch {
    // 兼容旧格式
    const json = atob(base64);
    return JSON.parse(json) as SerializableProject;
  }
}

/**
 * 触发文件下载
 */
export function downloadFile(content: string, filename: string, mimeType: string = 'application/json'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 读取文件内容
 */
export function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      resolve(e.target?.result as string);
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

/**
 * 生成分享 URL
 */
export function generateShareUrl(base64Data: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set('project', base64Data);
  return url.toString();
}

/**
 * 从 URL 解析分享数据
 */
export function parseShareUrl(url: string = window.location.href): string | null {
  const urlObj = new URL(url);
  return urlObj.searchParams.get('project');
}

/**
 * 复制文本到剪贴板
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 降级方案
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  }
}
