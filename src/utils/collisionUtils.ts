import type { Cabinet, Position, Dimensions } from '@/types/cabinet.types';

type Vertex = [number, number];

/**
 * 获取箱体的多边形顶点（基于实际形状，含旋转/翻转变换）
 * 导出供 debug 可视化使用
 */
export function getShapeVertices(cabinet: Cabinet, overridePosition?: Position): Vertex[] {
  const pos = overridePosition ?? cabinet.position;
  const { dimensions: { width: w, height: h }, type } = cabinet;
  const x = pos.x;
  const y = pos.y;
  const rotation = (cabinet as any).rotation as number || 0;
  const flipX  = (cabinet as any).flipX  as boolean || false;
  const flipY  = (cabinet as any).flipY  as boolean || false;

  let raw: Vertex[];

  switch (type) {
    case 'square':
    case 'rectangle':
      raw = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
      break;

    case 'rightTriangle':
      // 直角在左下角: (0,h), (w,h), (0,0)
      raw = [[x, y + h], [x + w, y + h], [x, y]];
      break;

    case 'triangle':
      // 等腰三角形: (0,h), (w/2,0), (w,h)
      raw = [[x, y + h], [x + w / 2, y], [x + w, y + h]];
      break;

    case 'quarterCircle': {
      // 圆弧圆心在 (x+w, y+h)，弧从 (x, y+h) 扫到 (x+w, y)
      const numPoints = 10;
      const arcCX = x + w;
      const arcCY = y + h;
      raw = [];
      for (let i = 0; i <= numPoints; i++) {
        const angle = Math.PI + (i / numPoints) * (Math.PI / 2);
        raw.push([arcCX + w * Math.cos(angle), arcCY + h * Math.sin(angle)]);
      }
      raw.push([x + w, y + h]); // 直角顶点
      break;
    }

    default:
      raw = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }

  if (!flipX && !flipY && rotation === 0) return raw;

  // 绕箱体中心应用翻转和旋转
  const cx = x + w / 2;
  const cy = y + h / 2;
  const angle = (rotation * Math.PI) / 180;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  return raw.map(([vx, vy]) => {
    let dx = vx - cx;
    let dy = vy - cy;
    if (flipX) dx = -dx;
    if (flipY) dy = -dy;
    if (rotation !== 0) {
      const ndx = dx * cosA - dy * sinA;
      const ndy = dx * sinA + dy * cosA;
      dx = ndx;
      dy = ndy;
    }
    return [cx + dx, cy + dy] as Vertex;
  });
}

/**
 * SAT（分离轴定理）多边形重叠检测，适用于所有凸多边形
 * 边界接触（<=）不算重叠
 */
function polygonsOverlap(poly1: Vertex[], poly2: Vertex[]): boolean {
  for (const poly of [poly1, poly2] as Vertex[][]) {
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % n];
      // 边的法向量
      const nx = -(by - ay);
      const ny = bx - ax;
      let min1 = Infinity, max1 = -Infinity;
      let min2 = Infinity, max2 = -Infinity;
      for (const [px, py] of poly1) {
        const p = px * nx + py * ny;
        if (p < min1) min1 = p;
        if (p > max1) max1 = p;
      }
      for (const [px, py] of poly2) {
        const p = px * nx + py * ny;
        if (p < min2) min2 = p;
        if (p > max2) max2 = p;
      }
      // 存在分离轴 → 不重叠（允许边界接触，0.5mm 容差消除浮点误差）
      if (max1 <= min2 + 0.5 || max2 <= min1 + 0.5) return false;
    }
  }
  return true;
}

/**
 * 保留原有接口（AABB），供旧代码兼容
 */
export function checkCollision(
  pos1: Position,
  dim1: Dimensions,
  pos2: Position,
  dim2: Dimensions,
): boolean {
  return (
    pos1.x < pos2.x + dim2.width &&
    pos1.x + dim1.width > pos2.x &&
    pos1.y < pos2.y + dim2.height &&
    pos1.y + dim1.height > pos2.y
  );
}

/**
 * 形状感知的碰撞检测（支持三角形、四分之一圆）
 */
export function checkCollisionWithExisting(
  cabinet: Cabinet,
  position: Position,
  allCabinets: Cabinet[],
  excludeIds: string[] = [],
): boolean {
  const sameGroupIds = cabinet.groupId
    ? allCabinets
        .filter((c) => c.groupId === cabinet.groupId && c.id !== cabinet.id)
        .map((c) => c.id)
    : [];
  const excludedIds = new Set([cabinet.id, ...excludeIds, ...sameGroupIds]);

  const v1 = getShapeVertices(cabinet, position);

  for (const other of allCabinets) {
    if (excludedIds.has(other.id)) continue;
    const v2 = getShapeVertices(other);
    if (polygonsOverlap(v1, v2)) return true;
  }
  return false;
}

/**
 * 找到不与其他箱体重叠的最近位置
 */
export function findNonOverlappingPosition(
  cabinet: Cabinet,
  desiredPosition: Position,
  allCabinets: Cabinet[],
  excludeIds: string[] = [],
  maxAttempts: number = 10,
): Position | null {
  if (!checkCollisionWithExisting(cabinet, desiredPosition, allCabinets, excludeIds)) {
    return desiredPosition;
  }

  const step = 250;
  const directions = [
    { x: step,  y: 0 },
    { x: -step, y: 0 },
    { x: 0,  y: step },
    { x: 0,  y: -step },
  ];

  for (let distance = 1; distance <= maxAttempts; distance++) {
    for (const dir of directions) {
      const testPosition = {
        x: desiredPosition.x + dir.x * distance,
        y: desiredPosition.y + dir.y * distance,
      };
      if (!checkCollisionWithExisting(cabinet, testPosition, allCabinets, excludeIds)) {
        return testPosition;
      }
    }
  }

  return null;
}
