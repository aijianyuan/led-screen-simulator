import React, { useEffect, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
} from "@dnd-kit/core";
import { Canvas } from "@/components/Canvas";
import { Canvas3D } from "@/components/Canvas3D";
import { MaterialPanel } from "@/components/MaterialPanel";
import { Toolbar } from "@/components/Toolbar";
import { CabinetLibraryManager } from "@/components/CabinetLibraryManager";
import { CabinetPropertiesPanel } from "@/components/CabinetPropertiesPanel";
import { TemplateGallery } from "@/components/TemplateGallery/TemplateGallery";
import { useCanvasStore } from "@/store";
import { useCabinetLibraryStore } from "@/store/cabinetLibraryStore";
import { useUserStore } from "@/store/userStore";
import { useTemplateStore } from "@/store/templateStore";
import { LoginModal } from "@/components/LoginModal/LoginModal";
import type { CabinetDefinition } from "@/types";
import { snapPosition } from "@/utils";
import "./App.css";

function App() {
  const user = useUserStore((s) => s.user);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dragDefinition, setDragDefinition] =
    useState<CabinetDefinition | null>(null);
  const [showProperties, setShowProperties] = useState(false);
  const addCabinet = useCanvasStore((state) => state.addCabinet);
  const loadFromShareLink = useCanvasStore((state) => state.loadFromShareLink);
  const viewMode = useCanvasStore((state) => state.viewMode);
  const zoom = useCanvasStore((state) => state.zoom);
  const panOffset = useCanvasStore((state) => state.panOffset);
  const isManagerOpen = useCabinetLibraryStore((state) => state.isManagerOpen);
  const isGalleryOpen = useTemplateStore((s) => s.isGalleryOpen);
  const initFromSupabase = useCabinetLibraryStore((state) => state.initFromSupabase);
  const selectedIds = useCanvasStore((state) => state.selectedIds);
  const rotateSelected = useCanvasStore((state) => state.rotateSelected);
  const flipSelected = useCanvasStore((state) => state.flipSelected);

  // 启动时从 Supabase 拉取最新箱体库
  useEffect(() => {
    initFromSupabase();
  }, [initFromSupabase]);

  // 检查 URL 中的分享数据
  useEffect(() => {
    const hasLoaded = loadFromShareLink();
    if (hasLoaded) {
      // 清除 URL 中的参数，避免刷新时重复加载
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [loadFromShareLink]);

  // 快捷键处理
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // P 键打开属性面板
      if (e.key === "p" || e.key === "P") {
        if (selectedIds.length > 0) {
          setShowProperties((prev) => !prev);
          e.preventDefault();
        }
      }

      // R 键顺时针旋转90°
      if ((e.key === "r" || e.key === "R") && selectedIds.length > 0) {
        rotateSelected();
        e.preventDefault();
      }
      // H 键水平镜像（左右翻转）
      if ((e.key === "h" || e.key === "H") && selectedIds.length > 0) {
        flipSelected('x');
        e.preventDefault();
      }
      // V 键垂直镜像（上下翻转）
      if ((e.key === "v" || e.key === "V") && selectedIds.length > 0) {
        flipSelected('y');
        e.preventDefault();
      }

      // Esc 键关闭属性面板
      if (e.key === "Escape") {
        setShowProperties(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIds, rotateSelected, flipSelected]);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id as string);

    const definition = active.data.current?.definition as CabinetDefinition;
    if (definition) {
      setDragDefinition(definition);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && over.id === "canvas") {
      const definition = active.data.current?.definition as CabinetDefinition;
      if (definition) {
        const rect = over.rect;
        // 获取拖拽元素相对于画布的位置
        const x = active.rect.current.translated?.left ?? 0;
        const y = active.rect.current.translated?.top ?? 0;

        // 计算相对于画布原点的位置
        const relativeX = x - rect.left;
        const relativeY = y - rect.top;

        // 考虑画布的平移和缩放，转换为世界坐标
        const worldX = (relativeX - panOffset.x) / zoom;
        const worldY = (relativeY - panOffset.y) / zoom;

        const snapped = snapPosition(worldX, worldY);

        // 使用新的箱体定义创建箱体
        // 注意：需要包含 type 属性用于渲染，以及扩展属性用于显示
        const newCabinet = {
          id: `cabinet-${Date.now()}`,
          definitionId: definition.id,
          model: definition.model,
          pixelPitch: definition.pixelPitch,
          shape: definition.shape,
          type: definition.shape, // 兼容旧版本渲染
          position: snapped,
          rotation: 0,
          dimensions: { width: definition.width, height: definition.height },
          power: definition.power,
          resolution: { ...definition.resolution },
          assemblyType: definition.assemblyTypes[0] || "flat",
          connectorType: definition.connectorType,
          color: definition.color, // 箱体颜色
          groupId: undefined,
        };

        addCabinet(newCabinet as any);
      }
    }

    setActiveId(null);
    setDragDefinition(null);
  };

  if (!user) return <LoginModal />;

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="app">
        <Toolbar />
        <div className="main-content">
          {viewMode === "2d" && <MaterialPanel />}
          {viewMode === "2d" ? <Canvas /> : <Canvas3D />}
        </div>
      </div>
      <DragOverlay>
        {activeId && dragDefinition && viewMode === "2d" ? (
          <div className="drag-preview">
            <div style={{ fontWeight: "bold" }}>{dragDefinition.model}</div>
            <div style={{ fontSize: "12px", opacity: 0.8 }}>
              {dragDefinition.pixelPitch} | {dragDefinition.width}×
              {dragDefinition.height}mm
            </div>
          </div>
        ) : null}
      </DragOverlay>
      {isManagerOpen && <CabinetLibraryManager />}
      {isGalleryOpen && <TemplateGallery />}
      {showProperties && selectedIds.length > 0 && (
        <CabinetPropertiesPanel
          isOpen={showProperties}
          onClose={() => setShowProperties(false)}
        />
      )}
    </DndContext>
  );
}

export default App;
