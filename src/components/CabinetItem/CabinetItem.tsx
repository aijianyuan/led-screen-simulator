import React, { useRef, useCallback } from "react";
import { useCanvasStore } from "@/store";
import type { Cabinet } from "@/types";
import { findEdgeSnapCandidate, type SnapCandidate, getWorldEdges, getEdgeConnectionDots } from "@/utils/edgeUtils";
import { useRoleAccess } from "@/hooks/useRoleAccess";
import styles from "./CabinetItem.module.css";

interface CabinetItemProps {
  cabinet: Cabinet;
  isSelected: boolean;
  zoom: number;
}

export const CabinetItem: React.FC<CabinetItemProps> = ({
  cabinet,
  isSelected,
  zoom,
}) => {
  const elementRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartMouseRef = useRef({ x: 0, y: 0 });
  // 记录所有选中箱体的起始位置
  const allStartPositionsRef = useRef<Map<string, { x: number; y: number }>>(
    new Map(),
  );
  // 记录磁吸候选（用于 mouseup 时使用）
  const snapCandidateRef = useRef<SnapCandidate | null>(null);

  const selectedIds = useCanvasStore((state) => state.selectedIds);
  const selectCabinet = useCanvasStore((state) => state.selectCabinet);
  const moveCabinetsToPosition = useCanvasStore(
    (state) => state.moveCabinetsToPosition,
  );
  const cabinets = useCanvasStore((state) => state.cabinets);
  const isGlobalDragging = useCanvasStore((state) => state.isDragging);
  const dragDelta = useCanvasStore((state) => state.dragDelta);
  const draggingIds = useCanvasStore((state) => state.draggingIds);
  const setDragging = useCanvasStore((state) => state.setDragging);
  const setDragDelta = useCanvasStore((state) => state.setDragDelta);
  const showProParams = useCanvasStore((state) => state.showProParams);
  const snapHighlight = useCanvasStore((state) => state.snapHighlight);
  const setSnapHighlight = useCanvasStore((state) => state.setSnapHighlight);
  const { canViewProParams } = useRoleAccess();

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();

      // 如果已经在拖拽中，不处理
      if (isGlobalDragging) return;

      const isMulti = e.shiftKey;
      selectCabinet(cabinet.id, isMulti);

      // 开始拖拽
      isDraggingRef.current = true;
      dragStartMouseRef.current = { x: e.clientX, y: e.clientY };

      // 确定要移动的箱体ID列表（如果当前箱体已被选中，则移动所有选中箱体）
      const idsToMove = selectedIds.includes(cabinet.id)
        ? selectedIds
        : [cabinet.id];

      // 记录所有要移动的箱体的起始位置
      allStartPositionsRef.current = new Map();
      idsToMove.forEach((id) => {
        const c = cabinets.find((cab) => cab.id === id);
        if (c) {
          allStartPositionsRef.current.set(id, {
            x: c.position.x,
            y: c.position.y,
          });
        }
      });

      // 设置全局拖拽状态
      setDragging(true, idsToMove);

      if (elementRef.current) {
        elementRef.current.style.cursor = "grabbing";
      }

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!isDraggingRef.current) return;

        // 计算鼠标移动的距离（转换为画布坐标）
        const deltaX = (moveEvent.clientX - dragStartMouseRef.current.x) / zoom;
        const deltaY = (moveEvent.clientY - dragStartMouseRef.current.y) / zoom;

        // 尝试边缘磁吸：找到当前拖拽箱体的吸附候选
        const draggedStartPos = allStartPositionsRef.current.get(cabinet.id);
        const draggedCabinet = cabinets.find((c) => c.id === cabinet.id);

        if (draggedStartPos && draggedCabinet) {
          const currentPos = {
            x: draggedStartPos.x + deltaX,
            y: draggedStartPos.y + deltaY,
          };
          const otherCabinets = cabinets.filter(
            (c) => !idsToMove.includes(c.id),
          );
          const candidate = findEdgeSnapCandidate(
            { ...draggedCabinet, position: currentPos },
            otherCabinets,
          );
          snapCandidateRef.current = candidate;

          if (candidate) {
            setSnapHighlight({ cabinetId: candidate.targetCabinetId, edgeId: candidate.targetEdgeId });
            // 使用磁吸偏移量替代自由拖拽偏移量
            const snapDeltaX = candidate.snappedPosition.x - draggedStartPos.x;
            const snapDeltaY = candidate.snappedPosition.y - draggedStartPos.y;
            setDragDelta({ x: snapDeltaX, y: snapDeltaY });
            return;
          }
        }

        // 无磁吸：正常自由拖拽
        snapCandidateRef.current = null;
        setSnapHighlight(null);
        setDragDelta({ x: deltaX, y: deltaY });
      };

      const handleMouseUp = (upEvent: MouseEvent) => {
        if (!isDraggingRef.current) return;

        isDraggingRef.current = false;

        // 计算最终位置
        const deltaX = (upEvent.clientX - dragStartMouseRef.current.x) / zoom;
        const deltaY = (upEvent.clientY - dragStartMouseRef.current.y) / zoom;

        // 计算拖拽 cabinet 的最终吸附位置
        const draggedStartPos = allStartPositionsRef.current.get(cabinet.id);
        if (!draggedStartPos) {
          setDragging(false);
          return;
        }

        let appliedDeltaX: number;
        let appliedDeltaY: number;

        const candidate = snapCandidateRef.current;
        snapCandidateRef.current = null;

        if (candidate) {
          // 使用边缘磁吸位置
          appliedDeltaX = candidate.snappedPosition.x - draggedStartPos.x;
          appliedDeltaY = candidate.snappedPosition.y - draggedStartPos.y;
        } else {
          // 无吸附：自由落点（精确到 1mm，不强推 250mm 格点）
          appliedDeltaX = Math.round(deltaX);
          appliedDeltaY = Math.round(deltaY);
        }

        // 重置光标
        if (elementRef.current) {
          elementRef.current.style.cursor = "move";
        }

        // 清除全局拖拽状态
        setDragging(false);

        // 批量更新所有选中箱体的位置
        const positions = new Map<string, { x: number; y: number }>();

        idsToMove.forEach((id) => {
          const startPos = allStartPositionsRef.current.get(id);
          if (startPos) {
            positions.set(id, {
              x: startPos.x + appliedDeltaX,
              y: startPos.y + appliedDeltaY,
            });
          }
        });

        moveCabinetsToPosition(positions);

        // 移除事件监听
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };

      // 添加全局鼠标事件监听
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [
      cabinet.id,
      zoom,
      selectedIds,
      selectCabinet,
      moveCabinetsToPosition,
      cabinets,
      isGlobalDragging,
      setDragging,
      setDragDelta,
      setSnapHighlight,
    ],
  );

  // 计算视觉偏移：如果是当前正在拖拽的组的一部分，应用全局拖拽偏移
  const visualOffset = React.useMemo(() => {
    if (isGlobalDragging && draggingIds.includes(cabinet.id)) {
      return {
        x: dragDelta.x,
        y: dragDelta.y,
      };
    }
    return { x: 0, y: 0 };
  }, [isGlobalDragging, draggingIds, cabinet.id, dragDelta]);

  // 根据箱体定义获取颜色
  const getShapeColor = () => {
    const shape = cabinet.shape || cabinet.type;
    // 优先使用定义的颜色，如果没有则使用默认颜色
    const fillColor = cabinet.color || getDefaultColor(shape);
    const strokeColor = isSelected ? "#fbbf24" : darkenColor(fillColor);
    return { fill: fillColor, stroke: strokeColor };
  };

  // 获取默认颜色
  const getDefaultColor = (shape: string) => {
    switch (shape) {
      case "square":
      case "rectangle":
        return "#3b82f6";
      case "triangle":
        return "#10b981";
      case "rightTriangle":
        return "#8b5cf6";
      case "quarterCircle":
        return "#f59e0b";
      default:
        return "#3b82f6";
    }
  };

  // 颜色加深函数
  const darkenColor = (hex: string) => {
    // 简单的颜色加深逻辑
    const colors: Record<string, string> = {
      "#3b82f6": "#1d4ed8",
      "#10b981": "#059669",
      "#f59e0b": "#d97706",
      "#8b5cf6": "#7c3aed",
      "#ec4899": "#db2777",
      "#ef4444": "#dc2626",
      "#06b6d4": "#0891b2",
      "#84cc16": "#65a30d",
    };
    return colors[hex] || "#1d4ed8";
  };

  const shapeColor = getShapeColor();

  const renderShape = () => {
    const { type, dimensions } = cabinet;
    const width = dimensions.width;
    const height = dimensions.height;

    let shapeEl: React.ReactElement | null = null;
    switch (type) {
      case "square":
      case "rectangle":
        shapeEl = (
          <rect
            x={0}
            y={0}
            width={width}
            height={height}
            fill={shapeColor.fill}
            stroke={shapeColor.stroke}
            strokeWidth={isSelected ? 3 : 2}
          />
        );
        break;

      case "triangle":
        shapeEl = (
          <polygon
            points={`0,${height} ${width / 2},0 ${width},${height}`}
            fill={shapeColor.fill}
            stroke={shapeColor.stroke}
            strokeWidth={isSelected ? 3 : 2}
          />
        );
        break;

      case "rightTriangle":
        shapeEl = (
          <polygon
            points={`0,${height} ${width},${height} 0,0`}
            fill={shapeColor.fill}
            stroke={shapeColor.stroke}
            strokeWidth={isSelected ? 3 : 2}
          />
        );
        break;

      case "quarterCircle":
        shapeEl = (
          <path
            d={`M 0 ${height} A ${width} ${height} 0 0 1 ${width} 0 L ${width} ${height} Z`}
            fill={shapeColor.fill}
            stroke={shapeColor.stroke}
            strokeWidth={isSelected ? 3 : 2}
          />
        );
        break;

      default:
        return null;
    }

    // 获取本地边数据并渲染连接点（清除旋转/翻转，CSS负责变换，避免双重变换）
    const localEdges = getWorldEdges({ ...cabinet, position: { x: 0, y: 0 }, rotation: 0, flipX: false, flipY: false });
    const dotElements: React.ReactElement[] = [];
    for (const edge of localEdges) {
      if (!edge.isConnectable) continue;
      const dots = getEdgeConnectionDots(edge);
      dots.forEach((dot, i) => {
        dotElements.push(
          <circle
            key={`${edge.id}-dot-${i}`}
            cx={dot.x}
            cy={dot.y}
            r={4}
            fill="rgba(255,255,255,0.9)"
            stroke="rgba(0,0,0,0.5)"
            strokeWidth={1}
            pointerEvents="none"
          />
        );
      });
    }

    return (
      <>
        {shapeEl}
        {dotElements}
      </>
    );
  };

  // 获取拼装类型图标
  const getAssemblyIcon = () => {
    switch (cabinet.assemblyType) {
      case "arc-left":
        return "◜";
      case "arc-right":
        return "◝";
      case "corner-left":
        return "∟";
      case "corner-right":
        return "⦣";
      default:
        return "";
    }
  };

  // 计算字符串长度
  const modelLength = (cabinet.model || "Unknown").length;
  const pitchLength = (cabinet.pixelPitch || "").length;
  const sizeLength = `${cabinet.dimensions.width}×${cabinet.dimensions.height}`
    .length;

  return (
    <div
      ref={elementRef}
      className={`${styles.cabinet} ${isSelected ? styles.selected : ""} ${snapHighlight?.cabinetId === cabinet.id ? styles.snapping : ""}`}
      style={{
        left: cabinet.position.x,
        top: cabinet.position.y,
        width: cabinet.dimensions.width,
        height: cabinet.dimensions.height,
        transform: (() => {
          const parts: string[] = [];
          if (visualOffset.x !== 0 || visualOffset.y !== 0)
            parts.push(`translate(${visualOffset.x}px, ${visualOffset.y}px)`);
          if (cabinet.rotation) parts.push(`rotate(${cabinet.rotation}deg)`);
          const sx = cabinet.flipX ? -1 : 1;
          const sy = cabinet.flipY ? -1 : 1;
          if (sx !== 1 || sy !== 1) parts.push(`scale(${sx}, ${sy})`);
          return parts.length > 0 ? parts.join(' ') : undefined;
        })(),
        transformOrigin: 'center center',
        willChange:
          isGlobalDragging && draggingIds.includes(cabinet.id)
            ? "transform"
            : undefined,
        zIndex: isSelected ? 100 : undefined,
        ["--cabinet-width" as string]: cabinet.dimensions.width,
        ["--model-length" as string]: modelLength,
        ["--pitch-length" as string]: pitchLength,
        ["--size-length" as string]: sizeLength,
      }}
      onMouseDown={handleMouseDown}
      title={`${cabinet.model || "Unknown"} ${cabinet.pixelPitch || ""}\n${cabinet.dimensions.width}×${cabinet.dimensions.height}mm | ${cabinet.power || 0}W\nResolution: ${cabinet.resolution?.width || 0}×${cabinet.resolution?.height || 0}px`}
    >
      <svg
        width={cabinet.dimensions.width}
        height={cabinet.dimensions.height}
        className={styles.svg}
      >
        {renderShape()}
      </svg>

      {/* 中央信息区域 */}
      <div className={styles.centerInfo}>
        {cabinet.model && (
          <span className={styles.centerModel}>{cabinet.model}</span>
        )}
        {canViewProParams && showProParams && cabinet.pixelPitch && (
          <span className={styles.centerPitch}>{cabinet.pixelPitch}</span>
        )}
        <span className={styles.centerSize}>
          {cabinet.dimensions.width}×{cabinet.dimensions.height}
        </span>
      </div>

      {/* 拼装类型指示 - 右上角小图标 */}
      {cabinet.assemblyType && cabinet.assemblyType !== "flat" && (
        <span className={styles.assemblyIcon}>{getAssemblyIcon()}</span>
      )}
    </div>
  );
};
