import type { CabinetType } from './cabinet.types';

// 点间距类型
export type PixelPitch = 'P0.9' | 'P1.2' | 'P1.5' | 'P1.9' | 'P2.5' | 'P2.9' | 'P3.9' | 'P4.8';

// 拼装属性类型
export type AssemblyType = 'flat' | 'arc-left' | 'arc-right' | 'corner-left' | 'corner-right';

// 连接器类型
export type ConnectorType = 'standard' | 'curved' | 'corner' | 'magnetic';

// 箱体定义（库中模板）
export interface CabinetDefinition {
  id: string;
  model: string;              // 型号：如 MG9, Rubik
  pixelPitch: PixelPitch;     // 点间距：如 P2.9
  shape: CabinetType;         // 形状
  width: number;              // 宽度(mm)
  height: number;             // 高度(mm)
  power: number;              // 功率(W)
  resolution: {               // 分辨率
    width: number;
    height: number;
  };
  assemblyTypes: AssemblyType[]; // 支持的拼装方式
  connectorType: ConnectorType;  // 连接器类型
  color: string;              // 箱体颜色（HEX格式）
  maxArcAngle?: number;       // 最大弧形角度（弧形箱体）
  weight?: number;            // 重量(kg)
  description?: string;       // 描述
  createdAt: string;
  updatedAt: string;
}

// 扩展的 Cabinet 类型（包含实例属性）
export interface CabinetWithProperties {
  id: string;
  definitionId: string;       // 关联的箱体定义ID
  model: string;
  pixelPitch: PixelPitch;
  shape: CabinetType;
  position: { x: number; y: number };
  rotation: number;
  dimensions: { width: number; height: number };
  power: number;
  resolution: { width: number; height: number };
  assemblyType: AssemblyType;
  connectorType: ConnectorType;
  arcAngle?: number;          // 当前弧形角度
  groupId?: string;
}

// 箱体库筛选条件
export interface CabinetLibraryFilter {
  searchQuery: string;
  pixelPitch?: PixelPitch | 'all';
  shape?: CabinetType | 'all';
  assemblyType?: AssemblyType | 'all';
}

// 默认箱体库数据（MG11-MG16 异形屏系列）
export const DEFAULT_CABINET_LIBRARY: CabinetDefinition[] = [
  // ── MG11 长方形 500×125mm ──────────────────────────────────────────────────
  {
    id: 'mg11-p29',
    model: 'MG11',
    pixelPitch: 'P2.9',
    shape: 'rectangle',
    width: 500,
    height: 125,
    power: 75,
    resolution: { width: 168, height: 42 },
    assemblyTypes: ['flat'],
    connectorType: 'standard',
    color: '#3b82f6',
    weight: 5.0,
    description: 'MG11 长方形 500×125mm，四边均可连接',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  // ── MG12 等腰直角三角形 直角边500mm ────────────────────────────────────────
  {
    id: 'mg12-p29',
    model: 'MG12',
    pixelPitch: 'P2.9',
    shape: 'rightTriangle',
    width: 500,
    height: 500,
    power: 120,
    resolution: { width: 168, height: 168 },
    assemblyTypes: ['flat'],
    connectorType: 'standard',
    color: '#10b981',
    weight: 8.0,
    description: 'MG12 等腰直角三角形 直角边500mm，两条直角边可连接',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  // ── MG13 四分之一圆 半径500mm ──────────────────────────────────────────────
  {
    id: 'mg13-p29',
    model: 'MG13',
    pixelPitch: 'P2.9',
    shape: 'quarterCircle',
    width: 500,
    height: 500,
    power: 130,
    resolution: { width: 168, height: 168 },
    assemblyTypes: ['flat'],
    connectorType: 'standard',
    color: '#f59e0b',
    weight: 8.5,
    description: 'MG13 四分之一圆 半径500mm，两条直边（半径）可连接',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  // ── MG14 直角三角形 短边250mm 长边500mm ─────────────────────────────────────
  {
    id: 'mg14-p29',
    model: 'MG14',
    pixelPitch: 'P2.9',
    shape: 'rightTriangle',
    width: 250,
    height: 500,
    power: 75,
    resolution: { width: 84, height: 168 },
    assemblyTypes: ['flat'],
    connectorType: 'standard',
    color: '#8b5cf6',
    weight: 5.5,
    description: 'MG14 直角三角形 短边250mm 长边500mm，两条直角边可连接',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  // ── MG15 长方形 250×500mm ──────────────────────────────────────────────────
  {
    id: 'mg15-p29',
    model: 'MG15',
    pixelPitch: 'P2.9',
    shape: 'rectangle',
    width: 250,
    height: 500,
    power: 100,
    resolution: { width: 84, height: 168 },
    assemblyTypes: ['flat'],
    connectorType: 'standard',
    color: '#06b6d4',
    weight: 7.0,
    description: 'MG15 长方形 250×500mm，四边均可连接',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  // ── MG16 正方形 250×250mm ──────────────────────────────────────────────────
  {
    id: 'mg16-p29',
    model: 'MG16',
    pixelPitch: 'P2.9',
    shape: 'square',
    width: 250,
    height: 250,
    power: 50,
    resolution: { width: 84, height: 84 },
    assemblyTypes: ['flat'],
    connectorType: 'standard',
    color: '#84cc16',
    weight: 4.0,
    description: 'MG16 正方形 250×250mm，四边均可连接',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// 点间距选项
export const PIXEL_PITCH_OPTIONS: { value: PixelPitch; label: string }[] = [
  { value: 'P0.9', label: 'P0.9 (Fine Pitch)' },
  { value: 'P1.2', label: 'P1.2 (Indoor HD)' },
  { value: 'P1.5', label: 'P1.5 (Indoor)' },
  { value: 'P1.9', label: 'P1.9 (Standard HD)' },
  { value: 'P2.5', label: 'P2.5 (Rental)' },
  { value: 'P2.9', label: 'P2.9 (Rental Standard)' },
  { value: 'P3.9', label: 'P3.9 (Outdoor)' },
  { value: 'P4.8', label: 'P4.8 (Large Outdoor)' },
];

// 拼装类型选项
export const ASSEMBLY_TYPE_OPTIONS: { value: AssemblyType; label: string; icon: string }[] = [
  { value: 'flat', label: 'Flat', icon: '▭' },
  { value: 'arc-left', label: 'Arc Left', icon: '◜' },
  { value: 'arc-right', label: 'Arc Right', icon: '◝' },
  { value: 'corner-left', label: 'Corner Left', icon: '∟' },
  { value: 'corner-right', label: 'Corner Right', icon: '⦣' },
];

// 连接器类型选项
export const CONNECTOR_TYPE_OPTIONS: { value: ConnectorType; label: string }[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'curved', label: 'Curved' },
  { value: 'corner', label: 'Corner' },
  { value: 'magnetic', label: 'Magnetic' },
];
