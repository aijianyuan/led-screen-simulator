import React, { useMemo, useCallback, useRef, useState } from 'react';
import { useCanvasStore } from '@/store';
import styles from './MiniMap.module.css';

const MAP_WIDTH = 200;
const MAP_HEIGHT = 150;

export const MiniMap: React.FC = () => {
  const cabinets = useCanvasStore((state) => state.cabinets);
  const zoom = useCanvasStore((state) => state.zoom);
  const panOffset = useCanvasStore((state) => state.panOffset);
  const setPanOffset = useCanvasStore((state) => state.setPanOffset);
  const miniMapRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // 用 ref 存最新的计算值，供全局鼠标事件读取（避免闭包旧值）
  const liveRef = useRef({ scale: 1, bounds: { minX: 0, minY: 0 }, zoom, panOffset, setPanOffset });

  // 计算所有箱体的边界框
  const bounds = useMemo(() => {
    if (cabinets.length === 0) {
      return { minX: -5000, maxX: 5000, minY: -5000, maxY: 5000 };
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    cabinets.forEach((c) => {
      minX = Math.min(minX, c.position.x);
      maxX = Math.max(maxX, c.position.x + c.dimensions.width);
      minY = Math.min(minY, c.position.y);
      maxY = Math.max(maxY, c.position.y + c.dimensions.height);
    });
    const pad = 500;
    return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
  }, [cabinets]);

  const scaleX = MAP_WIDTH  / (bounds.maxX - bounds.minX);
  const scaleY = MAP_HEIGHT / (bounds.maxY - bounds.minY);
  const scale = Math.min(scaleX, scaleY);

  // 每次渲染都把最新值写进 ref，让 window 事件回调读到最新数据
  liveRef.current = { scale, bounds, zoom, panOffset, setPanOffset };

  const worldToMap = useCallback((wx: number, wy: number) => ({
    x: (wx - bounds.minX) * scale,
    y: (wy - bounds.minY) * scale,
  }), [bounds, scale]);

  // 小地图坐标 → 世界坐标
  const mapToWorld = (mx: number, my: number) => ({
    x: mx / liveRef.current.scale + liveRef.current.bounds.minX,
    y: my / liveRef.current.scale + liveRef.current.bounds.minY,
  });

  // 获取主画布容器的 DOM rect（通过 id 直接查找，避免 parentElement 遍历脆弱）
  const getCanvasRect = () =>
    (document.querySelector('[data-export-canvas]') as HTMLElement | null)?.getBoundingClientRect() ?? null;

  // 将世界坐标 worldX/Y 移到画布中心
  const centerOn = (worldX: number, worldY: number) => {
    const rect = getCanvasRect();
    if (!rect) return;
    const { zoom: z, setPanOffset: set } = liveRef.current;
    set(rect.width / 2 - worldX * z, rect.height / 2 - worldY * z);
  };

  // 计算视口框在 minimap 中的位置
  const viewportRect = useMemo(() => {
    const rect = getCanvasRect();
    if (!rect) return null;
    const viewW = rect.width  / zoom;
    const viewH = rect.height / zoom;
    const viewX = -panOffset.x / zoom;
    const viewY = -panOffset.y / zoom;
    const tl = worldToMap(viewX, viewY);
    const br = worldToMap(viewX + viewW, viewY + viewH);
    return { x: tl.x, y: tl.y, width: br.x - tl.x, height: br.y - tl.y };
  }, [panOffset, zoom, worldToMap]);

  // 鼠标按下视口框 → 拖拽平移
  const handleViewportMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation(); // 不触发底层 minimap 的 click
    e.preventDefault();
    setIsDragging(true);

    const startMx = e.clientX;
    const startMy = e.clientY;
    const startPan = { ...liveRef.current.panOffset };

    const onMove = (me: MouseEvent) => {
      const dx = me.clientX - startMx;
      const dy = me.clientY - startMy;
      // minimap 上移动 dx px = 世界坐标移动 dx/scale，再乘主画布 zoom
      const { scale: s, zoom: z, setPanOffset: set } = liveRef.current;
      set(startPan.x - (dx / s) * z, startPan.y - (dy / s) * z);
    };
    const onUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, []);

  // 点击 minimap 空白处 → 跳转到点击位置
  const handleMapClick = useCallback((e: React.MouseEvent) => {
    const rect = miniMapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const { x: wx, y: wy } = mapToWorld(mx, my);
    centerOn(wx, wy);
  }, []);

  return (
    <div className={styles.miniMapContainer}>
      <h4 className={styles.title}>Overview</h4>
      <div
        ref={miniMapRef}
        className={styles.miniMap}
        style={{ width: MAP_WIDTH, height: MAP_HEIGHT }}
        onClick={handleMapClick}
      >
        {/* 箱体缩略图 */}
        {cabinets.map((cabinet) => {
          const pos = worldToMap(cabinet.position.x, cabinet.position.y);
          return (
            <div
              key={cabinet.id}
              className={styles.cabinetThumb}
              style={{
                left: pos.x,
                top: pos.y,
                width: Math.max(cabinet.dimensions.width * scale, 2),
                height: Math.max(cabinet.dimensions.height * scale, 2),
                backgroundColor: (cabinet as any).color || '#3b82f6',
              }}
            />
          );
        })}

        {/* 视口指示框（可拖拽） */}
        {viewportRect && (
          <div
            className={styles.viewport}
            style={{
              left: viewportRect.x,
              top: viewportRect.y,
              width: Math.max(viewportRect.width, 4),
              height: Math.max(viewportRect.height, 4),
              cursor: isDragging ? 'grabbing' : 'grab',
              pointerEvents: 'auto',
            }}
            onMouseDown={handleViewportMouseDown}
          />
        )}
      </div>
      <p className={styles.hint}>拖拽视口框或点击导航</p>
    </div>
  );
};
