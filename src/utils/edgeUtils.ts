import type { Cabinet } from '@/types/cabinet.types';

export interface EdgeData {
  id: string;
  isConnectable: boolean;
  lengthMm: number;
  connectionPoints: number;
  // World space midpoint (depends on cabinet position)
  midX: number;
  midY: number;
  // Outward unit normal
  normalX: number;
  normalY: number;
  // Local space midpoint (offset from cabinet top-left corner)
  localMidX: number;
  localMidY: number;
}

export interface SnapCandidate {
  snappedPosition: { x: number; y: number };
  draggedEdgeId: string;
  targetCabinetId: string;
  targetEdgeId: string;
  distance: number;
}

export interface Connection {
  id: string;
  cabinetAId: string;
  cabinetBId: string;
  edgeAId: string;
  edgeBId: string;
  worldMidX: number;
  worldMidY: number;
  connectionPoints: number;
}

/**
 * 根据边长返回连接点数量
 * 500mm -> 3点, 250mm -> 2点, 125mm -> 1点
 */
function getConnectionPoints(lengthMm: number): number {
  if (lengthMm >= 450) return 3;
  if (lengthMm >= 200) return 2;
  return 1;
}

/**
 * 获取箱体所有边在世界坐标系中的数据
 * 规则：矩形所有边、四分之一圆两条直边（半径）、直角三角形两条直角边 可连接
 *       等腰三角形斜边、四分之一圆弧边 不可连接
 */
export function getWorldEdges(cabinet: Cabinet): EdgeData[] {
  const rotation = (cabinet as any).rotation as number || 0;
  const flipX = (cabinet as any).flipX as boolean || false;
  const flipY = (cabinet as any).flipY as boolean || false;
  const {
    type,
    position: { x, y },
    dimensions: { width: w, height: h },
  } = cabinet;

  let edges: EdgeData[];

  switch (type) {
    case 'square':
    case 'rectangle': {
      edges = [
        {
          id: 'top',
          isConnectable: true,
          lengthMm: w,
          connectionPoints: getConnectionPoints(w),
          midX: x + w / 2, midY: y,
          normalX: 0, normalY: -1,
          localMidX: w / 2, localMidY: 0,
        },
        {
          id: 'right',
          isConnectable: true,
          lengthMm: h,
          connectionPoints: getConnectionPoints(h),
          midX: x + w, midY: y + h / 2,
          normalX: 1, normalY: 0,
          localMidX: w, localMidY: h / 2,
        },
        {
          id: 'bottom',
          isConnectable: true,
          lengthMm: w,
          connectionPoints: getConnectionPoints(w),
          midX: x + w / 2, midY: y + h,
          normalX: 0, normalY: 1,
          localMidX: w / 2, localMidY: h,
        },
        {
          id: 'left',
          isConnectable: true,
          lengthMm: h,
          connectionPoints: getConnectionPoints(h),
          midX: x, midY: y + h / 2,
          normalX: -1, normalY: 0,
          localMidX: 0, localMidY: h / 2,
        },
      ];
      break;
    }

    case 'rightTriangle': {
      const hypLen = Math.sqrt(w * w + h * h);
      edges = [
        {
          id: 'bottom',
          isConnectable: true,
          lengthMm: w,
          connectionPoints: getConnectionPoints(w),
          midX: x + w / 2, midY: y + h,
          normalX: 0, normalY: 1,
          localMidX: w / 2, localMidY: h,
        },
        {
          id: 'left',
          isConnectable: true,
          lengthMm: h,
          connectionPoints: getConnectionPoints(h),
          midX: x, midY: y + h / 2,
          normalX: -1, normalY: 0,
          localMidX: 0, localMidY: h / 2,
        },
        {
          id: 'hyp',
          isConnectable: false,
          lengthMm: hypLen,
          connectionPoints: 0,
          midX: x + w / 2, midY: y + h / 2,
          normalX: h / hypLen, normalY: -w / hypLen,
          localMidX: w / 2, localMidY: h / 2,
        },
      ];
      break;
    }

    case 'quarterCircle': {
      edges = [
        {
          id: 'right',
          isConnectable: true,
          lengthMm: h,
          connectionPoints: getConnectionPoints(h),
          midX: x + w, midY: y + h / 2,
          normalX: 1, normalY: 0,
          localMidX: w, localMidY: h / 2,
        },
        {
          id: 'bottom',
          isConnectable: true,
          lengthMm: w,
          connectionPoints: getConnectionPoints(w),
          midX: x + w / 2, midY: y + h,
          normalX: 0, normalY: 1,
          localMidX: w / 2, localMidY: h,
        },
        {
          id: 'arc',
          isConnectable: false,
          lengthMm: (Math.PI * w) / 2,
          connectionPoints: 0,
          midX: x + w * (1 - Math.SQRT2 / 2),
          midY: y + h * (1 - Math.SQRT2 / 2),
          normalX: -Math.SQRT2 / 2, normalY: -Math.SQRT2 / 2,
          localMidX: w * (1 - Math.SQRT2 / 2),
          localMidY: h * (1 - Math.SQRT2 / 2),
        },
      ];
      break;
    }

    case 'triangle': {
      const sideLen = Math.sqrt((w / 2) * (w / 2) + h * h);
      edges = [
        {
          id: 'bottom',
          isConnectable: true,
          lengthMm: w,
          connectionPoints: getConnectionPoints(w),
          midX: x + w / 2, midY: y + h,
          normalX: 0, normalY: 1,
          localMidX: w / 2, localMidY: h,
        },
        {
          id: 'left-side',
          isConnectable: false,
          lengthMm: sideLen,
          connectionPoints: 0,
          midX: x + w / 4, midY: y + h / 2,
          normalX: -h / sideLen, normalY: -(w / 2) / sideLen,
          localMidX: w / 4, localMidY: h / 2,
        },
        {
          id: 'right-side',
          isConnectable: false,
          lengthMm: sideLen,
          connectionPoints: 0,
          midX: x + (3 * w) / 4, midY: y + h / 2,
          normalX: h / sideLen, normalY: -(w / 2) / sideLen,
          localMidX: (3 * w) / 4, localMidY: h / 2,
        },
      ];
      break;
    }

    default:
      return [];
  }

  // 应用镜像翻转（先翻转再旋转）
  if (flipX || flipY) {
    edges = edges.map((edge) => {
      let { normalX, normalY, midX, midY, localMidX, localMidY } = edge;
      if (flipX) {
        normalX = -normalX;
        midX = x + w - (midX - x);
        localMidX = w - localMidX;
      }
      if (flipY) {
        normalY = -normalY;
        midY = y + h - (midY - y);
        localMidY = h - localMidY;
      }
      return { ...edge, normalX, normalY, midX, midY, localMidX, localMidY };
    });
  }

  if (rotation === 0) return edges;

  // 应用旋转变换（顺时针，屏幕坐标系）
  const angle = (rotation * Math.PI) / 180;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const cx = x + w / 2;
  const cy = y + h / 2;

  return edges.map((edge) => {
    const nx = edge.normalX * cosA - edge.normalY * sinA;
    const ny = edge.normalX * sinA + edge.normalY * cosA;
    const dx = edge.midX - cx;
    const dy = edge.midY - cy;
    const newMidX = cx + dx * cosA - dy * sinA;
    const newMidY = cy + dx * sinA + dy * cosA;
    const ldx = edge.localMidX - w / 2;
    const ldy = edge.localMidY - h / 2;
    const newLocalMidX = w / 2 + ldx * cosA - ldy * sinA;
    const newLocalMidY = h / 2 + ldx * sinA + ldy * cosA;

    return {
      ...edge,
      normalX: nx,
      normalY: ny,
      midX: newMidX,
      midY: newMidY,
      localMidX: newLocalMidX,
      localMidY: newLocalMidY,
    };
  });
}

/**
 * 判断两条边是否可以相互连接：
 * - 均为可连接边
 * - 长度相同（允许1mm误差）
 * - 法向量反向（面对面）
 */
export function edgesCanConnect(eA: EdgeData, eB: EdgeData): boolean {
  if (!eA.isConnectable || !eB.isConnectable) return false;
  const dot = eA.normalX * eB.normalX + eA.normalY * eB.normalY;
  return dot < -0.95;
}

/**
 * 在拖拽时查找最佳连接点吸附候选
 * 遍历所有连接点对，找到距离最近的一对，吸附使两点重合
 */
export function findEdgeSnapCandidate(
  dragged: Cabinet,
  otherCabinets: Cabinet[],
  snapRadius = 60
): SnapCandidate | null {
  const draggedEdges = getWorldEdges(dragged);
  let best: SnapCandidate | null = null;
  let bestDist = snapRadius;

  for (const other of otherCabinets) {
    const targetEdges = getWorldEdges(other);
    for (const de of draggedEdges) {
      if (!de.isConnectable) continue;
      const localDots = getEdgeConnectionDots(de);
      if (localDots.length === 0) continue;
      // 拖拽箱体位置偏移（cabinet.position）
      const deOffX = de.midX - de.localMidX;
      const deOffY = de.midY - de.localMidY;

      for (const te of targetEdges) {
        if (!te.isConnectable) continue;
        // 法向量必须反向（面对面）
        const dot = de.normalX * te.normalX + de.normalY * te.normalY;
        if (dot >= -0.95) continue;

        const targetDots = getEdgeConnectionDots(te);
        if (targetDots.length === 0) continue;
        const teOffX = te.midX - te.localMidX;
        const teOffY = te.midY - te.localMidY;

        for (const dd of localDots) {
          const ddWorldX = deOffX + dd.x;
          const ddWorldY = deOffY + dd.y;

          for (const td of targetDots) {
            const tdWorldX = teOffX + td.x;
            const tdWorldY = teOffY + td.y;

            const dist = Math.hypot(ddWorldX - tdWorldX, ddWorldY - tdWorldY);
            if (dist < bestDist) {
              bestDist = dist;
              best = {
                snappedPosition: {
                  // 使拖拽连接点与目标连接点重合
                  x: tdWorldX - dd.x,
                  y: tdWorldY - dd.y,
                },
                draggedEdgeId: de.id,
                targetCabinetId: other.id,
                targetEdgeId: te.id,
                distance: dist,
              };
            }
          }
        }
      }
    }
  }

  return best;
}

/**
 * 找出当前画布上所有已连接的边对（基于连接点重合检测）
 */
export function findAllConnections(cabinets: Cabinet[]): Connection[] {
  const result: Connection[] = [];
  const TOUCH_TOLERANCE = 5; // mm

  for (let i = 0; i < cabinets.length; i++) {
    const cabA = cabinets[i];
    const edgesA = getWorldEdges(cabA);
    for (let j = i + 1; j < cabinets.length; j++) {
      const cabB = cabinets[j];
      const edgesB = getWorldEdges(cabB);

      for (const eA of edgesA) {
        if (!eA.isConnectable) continue;
        const dotsA = getEdgeConnectionDots(eA);
        if (dotsA.length === 0) continue;
        const offAX = eA.midX - eA.localMidX;
        const offAY = eA.midY - eA.localMidY;

        for (const eB of edgesB) {
          if (!eB.isConnectable) continue;
          const dot = eA.normalX * eB.normalX + eA.normalY * eB.normalY;
          if (dot >= -0.95) continue;

          const dotsB = getEdgeConnectionDots(eB);
          if (dotsB.length === 0) continue;
          const offBX = eB.midX - eB.localMidX;
          const offBY = eB.midY - eB.localMidY;

          let matchCount = 0;
          let sumX = 0;
          let sumY = 0;

          for (const dA of dotsA) {
            const wAX = offAX + dA.x;
            const wAY = offAY + dA.y;
            for (const dB of dotsB) {
              const wBX = offBX + dB.x;
              const wBY = offBY + dB.y;
              if (Math.hypot(wAX - wBX, wAY - wBY) < TOUCH_TOLERANCE) {
                matchCount++;
                sumX += (wAX + wBX) / 2;
                sumY += (wAY + wBY) / 2;
              }
            }
          }

          if (matchCount > 0) {
            result.push({
              id: `${cabA.id}-${eA.id}|${cabB.id}-${eB.id}`,
              cabinetAId: cabA.id,
              cabinetBId: cabB.id,
              edgeAId: eA.id,
              edgeBId: eB.id,
              worldMidX: sumX / matchCount,
              worldMidY: sumY / matchCount,
              connectionPoints: matchCount,
            });
          }
        }
      }
    }
  }

  return result;
}

export interface ConnectionDot {
  x: number; // local space (offset from cabinet top-left)
  y: number;
}

/**
 * 返回某条可连接边上连接点的本地坐标（均匀分布）
 */
export function getEdgeConnectionDots(edge: EdgeData): ConnectionDot[] {
  const n = edge.connectionPoints;
  if (n === 0 || !edge.isConnectable) return [];
  // Direction along edge (perpendicular to outward normal)
  const dx = -edge.normalY;
  const dy = edge.normalX;
  const dots: ConnectionDot[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / (n + 1) - 0.5;
    const offset = t * edge.lengthMm;
    dots.push({
      x: edge.localMidX + offset * dx,
      y: edge.localMidY + offset * dy,
    });
  }
  return dots;
}
