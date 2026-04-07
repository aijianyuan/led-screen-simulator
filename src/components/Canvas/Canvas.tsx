import React, {
  useRef,
  useState,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import { Globe } from "lucide-react";
import { useDroppable } from "@dnd-kit/core";
import { useCanvasStore } from "@/store";
import { MIN_ZOOM, MAX_ZOOM, ZOOM_STEP } from "@/constants";
import { CabinetItem } from "@/components/CabinetItem";
import { ConnectionLines } from "@/components/ConnectionLines";
import { getShapeVertices } from "@/utils/collisionUtils";
import styles from "./Canvas.module.css";

interface SelectionBox {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface AlignLine {
  x: number;
  y: number;
  x2: number;
  y2: number;
  direction: "horizontal" | "vertical";
}

export const Canvas: React.FC = () => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const { setNodeRef } = useDroppable({
    id: "canvas",
  });

  const [showCollisionDebug, setShowCollisionDebug] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const middleClickDraggedRef = useRef(false); // 中键是否发生了实际拖拽
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);
  const [isBoxSelecting, setIsBoxSelecting] = useState(false);
  const [alignLines, setAlignLines] = useState<AlignLine[]>([]);

  const zoom = useCanvasStore((state) => state.zoom);
  const panOffset = useCanvasStore((state) => state.panOffset);
  const showGrid = useCanvasStore((state) => state.showGrid);
  const cabinets = useCanvasStore((state) => state.cabinets);
  const selectedIds = useCanvasStore((state) => state.selectedIds);
  const connections = useCanvasStore((state) => state.connections);
  const setZoom = useCanvasStore((state) => state.setZoom);
  const setPanOffset = useCanvasStore((state) => state.setPanOffset);
  const clearSelection = useCanvasStore((state) => state.clearSelection);
  const selectCabinetsInArea = useCanvasStore(
    (state) => state.selectCabinetsInArea,
  );
  const moveSelectedByArrow = useCanvasStore(
    (state) => state.moveSelectedByArrow,
  );
  const removeCabinet = useCanvasStore((state) => state.removeCabinet);
  const selectCabinet = useCanvasStore((state) => state.selectCabinet);
  const copySelected = useCanvasStore((state) => state.copySelected);
  const paste = useCanvasStore((state) => state.paste);

  const handleGlobalView = useCallback(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    // 当前视口中心对应的世界坐标
    const { panOffset: pan, zoom: z } = useCanvasStore.getState();
    const worldCX = (rect.width  / 2 - pan.x) / z;
    const worldCY = (rect.height / 2 - pan.y) / z;
    // 以该世界坐标为中心，重新居中（pan = canvas_center - world * zoom）
    setPanOffset(rect.width  / 2 - worldCX * z, rect.height / 2 - worldCY * z);
  }, [setPanOffset]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
        e.preventDefault();
        isPanningRef.current = true;
        middleClickDraggedRef.current = false;
        // 直接读 store 最新值，避免闭包捕获旧 panOffset（大缩放时偏差尤其明显）
        const currentPan = useCanvasStore.getState().panOffset;
        panStartRef.current = { x: e.clientX - currentPan.x, y: e.clientY - currentPan.y };
        setIsPanning(true);

        const onMove = (me: MouseEvent) => {
          if (!isPanningRef.current) return;
          middleClickDraggedRef.current = true;
          setPanOffset(me.clientX - panStartRef.current.x, me.clientY - panStartRef.current.y);
        };
        const onUp = () => {
          isPanningRef.current = false;
          setIsPanning(false);
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      } else if (e.button === 0) {
        setIsBoxSelecting(true);
        setSelectionBox({
          startX: e.clientX,
          startY: e.clientY,
          currentX: e.clientX,
          currentY: e.clientY,
        });
        clearSelection();
      }
    },
    [clearSelection, setPanOffset],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isBoxSelecting && selectionBox) {
        setSelectionBox({
          ...selectionBox,
          currentX: e.clientX,
          currentY: e.clientY,
        });
      }
    },
    [isBoxSelecting, selectionBox],
  );

  const handleMouseUp = useCallback(() => {
    if (isBoxSelecting && selectionBox && canvasRef.current) {
      const boxLeft = Math.min(selectionBox.startX, selectionBox.currentX);
      const boxTop = Math.min(selectionBox.startY, selectionBox.currentY);
      const boxRight = Math.max(selectionBox.startX, selectionBox.currentX);
      const boxBottom = Math.max(selectionBox.startY, selectionBox.currentY);

      if (boxRight - boxLeft > 5 && boxBottom - boxTop > 5) {
        const rect = canvasRef.current.getBoundingClientRect();
        const canvasBoxLeft = (boxLeft - rect.left - panOffset.x) / zoom;
        const canvasBoxTop = (boxTop - rect.top - panOffset.y) / zoom;
        const canvasBoxRight = (boxRight - rect.left - panOffset.x) / zoom;
        const canvasBoxBottom = (boxBottom - rect.top - panOffset.y) / zoom;

        selectCabinetsInArea({
          x: canvasBoxLeft,
          y: canvasBoxTop,
          width: canvasBoxRight - canvasBoxLeft,
          height: canvasBoxBottom - canvasBoxTop,
        });
      }
    }

    setIsBoxSelecting(false);
    setSelectionBox(null);
  }, [isBoxSelecting, selectionBox, panOffset, zoom, selectCabinetsInArea]);

  // 对齐线计算
  const calculateAlignLines = useCallback(() => {
    const newLines: AlignLine[] = [];
    const ALIGN_THRESHOLD = 10;

    if (selectedIds.length === 0 || selectedIds.length > 3) {
      setAlignLines(newLines);
      return;
    }

    const selectedCabinets = cabinets.filter((c) => selectedIds.includes(c.id));
    const otherCabinets = cabinets.filter((c) => !selectedIds.includes(c.id));

    selectedCabinets.forEach((selected) => {
      const { width, height } = selected.dimensions;
      const position = selected.position;

      // 左对齐
      otherCabinets.forEach((other) => {
        if (Math.abs(position.x - other.position.x) < ALIGN_THRESHOLD) {
          newLines.push({
            x: position.x,
            y: position.y + height / 2,
            x2: position.x,
            y2: position.y + height / 2,
            direction: "horizontal",
          });
        }
      });
      // 右对齐
      otherCabinets.forEach((other) => {
        if (Math.abs(position.x + width - other.position.x) < ALIGN_THRESHOLD) {
          newLines.push({
            x: position.x + width,
            y: position.y + height / 2,
            x2: position.x + width,
            y2: position.y + height / 2,
            direction: "horizontal",
          });
        }
      });
      // 水平中心对齐
      otherCabinets.forEach((other) => {
        if (
          Math.abs(
            position.x +
              width / 2 -
              other.position.x -
              other.dimensions.width / 2,
          ) < ALIGN_THRESHOLD
        ) {
          newLines.push({
            x: position.x + width / 2,
            y: position.y + height / 2,
            x2: position.x + width / 2,
            y2: position.y + height / 2,
            direction: "horizontal",
          });
        }
      });

      // 上对齐
      otherCabinets.forEach((other) => {
        if (Math.abs(position.y - other.position.y) < ALIGN_THRESHOLD) {
          newLines.push({
            x: position.x + width / 2,
            y: position.y,
            x2: position.x + width / 2,
            y2: position.y,
            direction: "vertical",
          });
        }
      });
      // 下对齐
      otherCabinets.forEach((other) => {
        if (
          Math.abs(position.y + height - other.position.y) < ALIGN_THRESHOLD
        ) {
          newLines.push({
            x: position.x + width / 2,
            y: position.y + height,
            x2: position.x + width / 2,
            y2: position.y + height,
            direction: "vertical",
          });
        }
      });
      // 垂直中心对齐
      otherCabinets.forEach((other) => {
        if (
          Math.abs(
            position.y +
              height / 2 -
              other.position.y -
              other.dimensions.height / 2,
          ) < ALIGN_THRESHOLD
        ) {
          newLines.push({
            x: position.x + width / 2,
            y: position.y + height / 2,
            x2: position.x + width / 2,
            y2: position.y + height / 2,
            direction: "vertical",
          });
        }
      });
    });

    setAlignLines(newLines);
  }, [cabinets, selectedIds]);

  const viewportStyle = useMemo(
    () => ({
      transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
      transformOrigin: "0 0" as const,
    }),
    [panOffset.x, panOffset.y, zoom],
  );

  const selectionBoxStyle = useMemo(() => {
    if (!selectionBox) return null;

    const left = Math.min(selectionBox.startX, selectionBox.currentX);
    const top = Math.min(selectionBox.startY, selectionBox.currentY);
    const width = Math.abs(selectionBox.currentX - selectionBox.startX);
    const height = Math.abs(selectionBox.currentY - selectionBox.startY);

    // clientX/clientY 是相对于视口的，需要转换为相对于 canvasContainer 的坐标
    const containerRect = (
      canvasRef.current as HTMLElement
    )?.getBoundingClientRect();
    if (!containerRect) return null;

    const relativeLeft = left - containerRect.left;
    const relativeTop = top - containerRect.top;

    return {
      left: `${relativeLeft}px`,
      top: `${relativeTop}px`,
      width: `${width}px`,
      height: `${height}px`,
    };
  }, [selectionBox]);

  // 拖拽时重新计算对齐线
  useEffect(() => {
    calculateAlignLines();
  }, [selectedIds]);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
      const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom + delta));
      setZoom(newZoom);
    },
    [zoom, setZoom],
  );

  const handleWheelClick = useCallback(() => {
    // 拖拽过则不触发（否则松开后 onAuxClick 导致视角跳动）
    if (middleClickDraggedRef.current) {
      middleClickDraggedRef.current = false;
      return;
    }
    handleGlobalView();
  }, [handleGlobalView]);

  return (
    <div className={styles.canvasContainer}>
      <div className={styles.controls} data-export-exclude="true">
        <button
          onClick={handleGlobalView}
          className={styles.controlBtn}
          title="Reset View (1:1)"
        >
          Reset
        </button>
        <button
          onClick={handleGlobalView}
          className={styles.controlBtn}
          title="Global View (Double-click middle mouse)"
        >
          <Globe size={16} />
          <span>Global</span>
        </button>
        <span className={styles.zoomLevel}>{Math.round(zoom * 100)}%</span>
        <button
          onClick={() => setShowCollisionDebug((v) => !v)}
          className={styles.controlBtn}
          title="显示/隐藏碰撞区域"
          style={showCollisionDebug ? { color: '#f97316', borderColor: '#f97316' } : undefined}
        >
          碰撞区
        </button>
      </div>
      <ConnectionLines cabinets={cabinets} />
      <div
        ref={(node) => {
          setNodeRef(node);
          (canvasRef as React.MutableRefObject<HTMLDivElement | null>).current =
            node;
        }}
        data-export-canvas="true"
        className={styles.canvas}
        style={{ cursor: isPanning ? 'grabbing' : undefined }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onAuxClick={handleWheelClick}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className={styles.viewport} style={viewportStyle}>
          {showGrid && <div className={styles.grid} />}
          {cabinets.map((cabinet) => (
            <CabinetItem
              key={cabinet.id}
              cabinet={cabinet}
              isSelected={selectedIds.includes(cabinet.id)}
              zoom={zoom}
            />
          ))}

          {/* 碰撞区域 debug 可视化 */}
          {showCollisionDebug && cabinets.length > 0 && (
            <svg
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                overflow: 'visible',
              }}
            >
              {cabinets.map((cabinet) => {
                const verts = getShapeVertices(cabinet);
                const points = verts.map(([x, y]) => `${x},${y}`).join(' ');
                return (
                  <polygon
                    key={cabinet.id}
                    points={points}
                    fill="rgba(249,115,22,0.18)"
                    stroke="#f97316"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                  />
                );
              })}
            </svg>
          )}

          {/* 对齐线 */}
          {alignLines.length > 0 && (
            <svg className={styles.alignLines}>
              {alignLines.map((line, index) => (
                <line
                  key={`align-${index}`}
                  x1={line.x}
                  y1={line.y}
                  x2={line.x2}
                  y2={line.y2}
                  stroke="rgba(251, 146, 60, 0.8)"
                  strokeWidth={2}
                />
              ))}
            </svg>
          )}

          {/* 连接点标记 —— 在每个已连接的边中点显示绿色标记 */}
          {connections.length > 0 && (
            <svg
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                overflow: "visible",
              }}
            >
              {connections.map((conn) => (
                <g key={conn.id}>
                  {/* 连接指示点 */}
                  <circle
                    cx={conn.worldMidX}
                    cy={conn.worldMidY}
                    r={8}
                    fill="rgba(34, 197, 94, 0.9)"
                    stroke="#16a34a"
                    strokeWidth={1.5}
                  />
                  {/* 连接点数量 */}
                  <text
                    x={conn.worldMidX}
                    y={conn.worldMidY + 4}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight="bold"
                    fill="white"
                  >
                    {conn.connectionPoints}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>
      </div>

      {/* 框选框 - 渲染在 canvasContainer 内部，使用 absolute 定位 */}
      {selectionBox && selectionBoxStyle && (
        <div
          className={styles.selectionBox}
          style={{
            left: selectionBoxStyle.left,
            top: selectionBoxStyle.top,
            width: selectionBoxStyle.width,
            height: selectionBoxStyle.height,
          }}
        />
      )}
    </div>
  );
};
