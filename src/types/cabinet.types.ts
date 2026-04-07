export type CabinetType = "square" | "rectangle" | "triangle" | "quarterCircle" | "rightTriangle";

export interface Position {
  x: number;
  y: number;
}

export interface Dimensions {
  width: number;
  height: number;
}

export interface Cabinet {
  id: string;
  type: CabinetType;
  position: Position;
  rotation: number;
  flipX?: boolean;
  flipY?: boolean;
  dimensions: Dimensions;
  groupId?: string;
  arcAngle?: number;
  // 扩展属性（来自CabinetLibrary定义）
  definitionId?: string;
  model?: string;
  pixelPitch?: string;
  shape?: "square" | "rectangle" | "triangle" | "quarterCircle";
  power?: number;
  resolution?: { width: number; height: number };
  assemblyType?:
    | "flat"
    | "arc-left"
    | "arc-right"
    | "corner-left"
    | "corner-right";
  connectorType?: "standard" | "curved" | "corner" | "magnetic";
  color?: string;
}

export interface Group {
  id: string;
  cabinetIds: string[];
  name: string;
}

export interface CanvasState {
  zoom: number;
  panOffset: Position;
  cabinets: Cabinet[];
  groups: Map<string, Group>;
  selectedIds: string[];
}

export interface BatchArrangeConfig {
  cabinetType: CabinetType;
  rows: number;
  columns: number;
  startX: number;
  startY: number;
  gap?: number;
}

export interface ViewportState {
  scale: number;
  offsetX: number;
  offsetY: number;
}
