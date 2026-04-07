import React, { useState, useEffect } from "react";
import { X, Box, ChevronDown, ChevronUp } from "lucide-react";
import { useCanvasStore } from "@/store";
import type { Cabinet } from "@/types/cabinet.types";
import styles from "./CabinetPropertiesPanel.module.css";

interface CabinetPropertiesPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CabinetPropertiesPanel: React.FC<CabinetPropertiesPanelProps> = ({
  isOpen,
  onClose,
}) => {
  const selectedIds = useCanvasStore((state) => state.selectedIds);
  const cabinets = useCanvasStore((state) => state.cabinets);
  const updateCabinet = useCanvasStore((state) => state.updateCabinet);

  // 获取选中的第一个箱体（用于显示属性）
  const selectedCabinet = cabinets.find((c) => c.id === selectedIds[0]);

  // 如果有多个选中的箱体，显示多选提示
  const isMultipleSelected = selectedIds.length > 1;

  // 本地状态表单
  const [assemblyType, setAssemblyType] = useState(
    selectedCabinet?.assemblyType || "flat",
  );
  const [arcAngle, setArcAngle] = useState(selectedCabinet?.arcAngle || 10);

  // 当选中箱体改变时，更新表单
  useEffect(() => {
    if (selectedCabinet) {
      setAssemblyType(selectedCabinet.assemblyType || "flat");
      setArcAngle(selectedCabinet?.arcAngle || 10);
    }
  }, [selectedCabinet]);

  // 应用修改到所有选中的箱体
  const handleApplyToAll = () => {
    selectedIds.forEach((id) => {
      updateCabinet(id, {
        assemblyType,
        arcAngle,
      });
    });
  };

  // 应用修改到当前箱体
  const handleApply = () => {
    if (selectedCabinet) {
      updateCabinet(selectedCabinet.id, {
        assemblyType,
        arcAngle,
      });
    }
  };

  // 拼接类型选项
  const assemblyTypeOptions = [
    {
      value: "flat",
      label: "平面 (Flat)",
      icon: "━",
      description: "平面拼接，无弯曲",
    },
    {
      value: "arc-left",
      label: "左弧 (Arc Left)",
      icon: "◜",
      description: "向左弯曲的弧形拼接",
    },
    {
      value: "arc-right",
      label: "右弧 (Arc Right)",
      icon: "◝",
      description: "向右弯曲的弧形拼接",
    },
    {
      value: "corner-left",
      label: "左直角 (Corner Left)",
      icon: "∟",
      description: "左转90度直角拼接",
    },
    {
      value: "corner-right",
      label: "右直角 (Corner Right)",
      icon: "⦣",
      description: "右转90度直角拼接",
    },
  ] as const;

  // 获取当前类型的颜色
  const getTypeColor = (type: string) => {
    switch (type) {
      case "arc-left":
      case "arc-right":
        return "#3b82f6"; // 蓝色
      case "corner-left":
      case "corner-right":
        return "#10b981"; // 绿色
      default:
        return "#6b7280"; // 灰色
    }
  };

  if (!isOpen || !selectedCabinet) {
    return null;
  }

  return (
    <div
      className={`${styles.panel} ${isOpen ? styles.visible : styles.hidden}`}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>
          <Box size={20} />
          <span>
            {isMultipleSelected
              ? `${selectedIds.length} 箱体属性`
              : `箱体: ${selectedCabinet.model || "Unknown"}`}
          </span>
        </h2>
        <button className={styles.closeBtn} onClick={onClose} aria-label="关闭">
          <X size={20} />
        </button>
      </div>

      <div className={styles.content}>
        {/* 箱体信息 */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>基本信息</h3>
          <div className={styles.infoGrid}>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>型号:</span>
              <span className={styles.infoValue}>
                {selectedCabinet.model || "Unknown"}
              </span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>点距:</span>
              <span className={styles.infoValue}>
                {selectedCabinet.pixelPitch || "N/A"}
              </span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>尺寸:</span>
              <span className={styles.infoValue}>
                {selectedCabinet.dimensions.width}×
                {selectedCabinet.dimensions.height}mm
              </span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>功率:</span>
              <span className={styles.infoValue}>
                {selectedCabinet.power || 0}W
              </span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>分辨率:</span>
              <span className={styles.infoValue}>
                {selectedCabinet.resolution?.width || 0}×
                {selectedCabinet.resolution?.height || 0}px
              </span>
            </div>
          </div>
        </div>

        {/* 拼接类型设置 */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>拼接设置</h3>

          <div className={styles.formGroup}>
            <label className={styles.label}>拼接类型</label>
            <select
              value={assemblyType}
              onChange={(e) => setAssemblyType(e.target.value as any)}
              className={styles.select}
            >
              {assemblyTypeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.icon} {opt.label}
                </option>
              ))}
            </select>
            <p className={styles.description}>
              {
                assemblyTypeOptions.find((o) => o.value === assemblyType)
                  ?.description
              }
            </p>
          </div>

          {/* 弧形拼接时显示弧度设置 */}
          {assemblyType.includes("arc") && (
            <div className={styles.formGroup}>
              <label className={styles.label}>每块箱体弧度 (度)</label>
              <div className={styles.arcAngleInput}>
                <input
                  type="range"
                  min={1}
                  max={45}
                  step={1}
                  value={arcAngle}
                  onChange={(e) => setArcAngle(Number(e.target.value))}
                  className={styles.range}
                />
                <input
                  type="number"
                  min={1}
                  max={45}
                  value={arcAngle}
                  onChange={(e) => setArcAngle(Number(e.target.value))}
                  className={styles.numberInput}
                />
              </div>
              <div className={styles.arcPreview}>
                <div className={styles.arcInfo}>
                  <span className={styles.arcLabel}>当前弧度:</span>
                  <span
                    className={styles.arcValue}
                    style={{ color: getTypeColor(assemblyType) }}
                  >
                    {arcAngle}°
                  </span>
                </div>
                {selectedIds.length > 1 && (
                  <div className={styles.arcInfo}>
                    <span className={styles.arcLabel}>总弧度:</span>
                    <span
                      className={styles.arcValue}
                      style={{ color: getTypeColor(assemblyType) }}
                    >
                      {arcAngle * (selectedIds.length - 1)}°
                    </span>
                  </div>
                )}
              </div>
              <p className={styles.hint}>
                💡 较小的弧度会产生更平滑的圆弧，但需要更多箱体
              </p>
            </div>
          )}

          {/* 直角拼接说明 */}
          {assemblyType.includes("corner") && (
            <div className={styles.formGroup}>
              <p className={styles.description}>
                直角拼接会在3D视图中将相邻箱体旋转90度
              </p>
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className={styles.actions}>
          <button className={styles.applyBtn} onClick={handleApply}>
            应用
          </button>
          {isMultipleSelected && (
            <button className={styles.applyAllBtn} onClick={handleApplyToAll}>
              应用到所有选中 ({selectedIds.length})
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
