import React, { useState } from "react";
import { useCanvasStore } from "@/store";
import { useCabinetLibraryStore } from "@/store/cabinetLibraryStore";
import {
  Trash2,
  Group,
  Ungroup,
  Grid3X3,
  Undo2,
  Redo2,
  Save,
  Upload,
  Share2,
  Check,
  Box,
  Settings,
  Eye,
  EyeOff,
  LogOut,
  Camera,
  FileSpreadsheet,
  LayoutTemplate,
} from "lucide-react";
import { useUserStore } from "@/store/userStore";
import { useRoleAccess } from "@/hooks/useRoleAccess";
import { useTemplateStore } from "@/store/templateStore";
import { exportCanvasAsPng, downloadBomCsv } from "@/utils/exportUtils";
import styles from "./Toolbar.module.css";

export const Toolbar: React.FC = () => {
  const [showBatchDialog, setShowBatchDialog] = useState(false);
  const [showShareToast, setShowShareToast] = useState(false);
  const [isExportingImg, setIsExportingImg] = useState(false);
  const [batchConfig, setBatchConfig] = useState<{
    definitionId: string | null;
    rows: number;
    columns: number;
    gap: number;
  }>({
    definitionId: null,
    rows: 2,
    columns: 3,
    gap: 0,
  });
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const selectedIds = useCanvasStore((state) => state.selectedIds);
  const cabinets = useCanvasStore((state) => state.cabinets);
  const groups = useCanvasStore((state) => state.groups);
  const canUndo = useCanvasStore((state) => state.canUndo);
  const canRedo = useCanvasStore((state) => state.canRedo);
  const viewMode = useCanvasStore((state) => state.viewMode);
  const removeCabinet = useCanvasStore((state) => state.removeCabinet);
  const createGroup = useCanvasStore((state) => state.createGroup);
  const ungroup = useCanvasStore((state) => state.ungroup);
  const addCabinet = useCanvasStore((state) => state.addCabinet);
  const clearSelection = useCanvasStore((state) => state.clearSelection);
  const undo = useCanvasStore((state) => state.undo);
  const redo = useCanvasStore((state) => state.redo);
  const saveToFile = useCanvasStore((state) => state.saveToFile);
  const loadFromFile = useCanvasStore((state) => state.loadFromFile);
  const generateShareLink = useCanvasStore((state) => state.generateShareLink);
  const setViewMode = useCanvasStore((state) => state.setViewMode);
  const showProParams = useCanvasStore((state) => state.showProParams);
  const toggleProParams = useCanvasStore((state) => state.toggleProParams);
  const user = useUserStore((s) => s.user);
  const logout = useUserStore((s) => s.logout);
  const { canToggleProParams, canViewProParams } = useRoleAccess();
  const openGallery = useTemplateStore((s) => s.openGallery);

  const handleDelete = () => {
    selectedIds.forEach((id) => removeCabinet(id));
    clearSelection();
  };

  const handleGroup = () => {
    if (selectedIds.length > 1) {
      createGroup(selectedIds);
    }
  };

  const handleUngroup = () => {
    selectedIds.forEach((id) => {
      const cabinet = cabinets.find((c) => c.id === id);
      if (cabinet?.groupId) {
        ungroup(cabinet.groupId);
      }
    });
  };

  // 获取箱体库定义
  const cabinetDefinitions = useCabinetLibraryStore(
    (state) => state.definitions,
  );

  // 获取选中的箱体定义
  const selectedDefinition = cabinetDefinitions.find(
    (def) => def.id === batchConfig.definitionId,
  );

  const handleCreateBatch = () => {
    if (!selectedDefinition) return;

    // 使用箱体定义创建批量排列
    const { rows, columns, gap } = batchConfig;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const id = `cabinet-${Date.now()}-${row}-${col}`;
        const x = col * (selectedDefinition.width + gap);
        const y = row * (selectedDefinition.height + gap);

        const cabinet = {
          id,
          definitionId: selectedDefinition.id,
          model: selectedDefinition.model,
          pixelPitch: selectedDefinition.pixelPitch,
          shape: selectedDefinition.shape,
          type: selectedDefinition.shape,
          position: { x, y },
          rotation: 0,
          dimensions: {
            width: selectedDefinition.width,
            height: selectedDefinition.height,
          },
          power: selectedDefinition.power,
          resolution: { ...selectedDefinition.resolution },
          assemblyType: selectedDefinition.assemblyTypes[0] || "flat",
          connectorType: selectedDefinition.connectorType,
          color: selectedDefinition.color,
          groupId: undefined,
        };

        addCabinet(cabinet as any);
      }
    }

    setShowBatchDialog(false);
  };

  const handleSave = () => {
    saveToFile();
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await loadFromFile(file);
      } catch (error) {
        alert("Failed to load project file. Please check the file format.");
      }
    }
    // 重置 input 以便可以再次选择同一个文件
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleExportImage = async () => {
    setIsExportingImg(true);
    try {
      await exportCanvasAsPng();
    } catch (e) {
      alert('导出效果图失败，请稍后重试。');
    } finally {
      setIsExportingImg(false);
    }
  };

  const handleExportBom = () => {
    downloadBomCsv(cabinets);
  };

  const handleShare = async () => {
    try {
      await generateShareLink();
      setShowShareToast(true);
      setTimeout(() => setShowShareToast(false), 2000);
    } catch (error) {
      alert("Failed to generate share link.");
    }
  };

  const selectedCabinet = cabinets.find((c) => c.id === selectedIds[0]);
  const isInGroup = selectedCabinet?.groupId !== undefined;

  // 统计各类型箱体数量
  const cabinetStats = React.useMemo(() => {
    const stats: Record<string, number> = {
      square: 0,
      rectangle: 0,
      triangle: 0,
      quarterCircle: 0,
    };
    cabinets.forEach((c: any) => {
      const type = c.type || c.shape || "square";
      if (type in stats) {
        stats[type]++;
      }
    });
    return stats;
  }, [cabinets]);

  // 计算总功率 (kW)
  const totalPowerKW = React.useMemo(() => {
    const totalWatts = cabinets.reduce((sum, c) => {
      return sum + (c.power || 0);
    }, 0);
    return (totalWatts / 1000).toFixed(2);
  }, [cabinets]);

  // 计算总像素 (根据画布实际布局)
  const totalPixels = React.useMemo(() => {
    if (cabinets.length === 0) {
      return { width: 0, height: 0 };
    }

    // 按x坐标分组（同一列的箱体）
    const columnsMap = new Map<number, typeof cabinets>();

    for (const c of cabinets) {
      const x = c.position.x;
      // 找到相近的x坐标（网格对齐的箱体）
      let matched = false;
      for (const [existingX] of columnsMap) {
        if (Math.abs(x - existingX) < 10) {
          // 10mm容差
          columnsMap.get(existingX)!.push(c);
          matched = true;
          break;
        }
      }
      if (!matched) {
        columnsMap.set(x, [c]);
      }
    }

    // 按y坐标分组（同一行的箱体）
    const rowsMap = new Map<number, typeof cabinets>();

    for (const c of cabinets) {
      const y = c.position.y;
      let matched = false;
      for (const [existingY] of rowsMap) {
        if (Math.abs(y - existingY) < 10) {
          // 10mm容差
          rowsMap.get(existingY)!.push(c);
          matched = true;
          break;
        }
      }
      if (!matched) {
        rowsMap.set(y, [c]);
      }
    }

    // 计算总宽度：对每一列取最大分辨率宽度（同一列箱体宽度相同）
    let totalWidth = 0;
    for (const [, columnCabinets] of columnsMap) {
      // 取该列第一个箱体的分辨率宽度
      const colWidth = columnCabinets[0]?.resolution?.width || 0;
      totalWidth += colWidth;
    }

    // 计算总高度：对每一行取最大分辨率高度
    let totalHeight = 0;
    for (const [, rowCabinets] of rowsMap) {
      // 取该行第一个箱体的分辨率高度
      const rowHeight = rowCabinets[0]?.resolution?.height || 0;
      totalHeight += rowHeight;
    }

    return {
      width: totalWidth,
      height: totalHeight,
    };
  }, [cabinets]);

  const typeNames: Record<string, string> = {
    square: "□",
    rectangle: "▭",
    triangle: "△",
    quarterCircle: "◜",
  };

  return (
    <div className={styles.toolbar}>
      <div className={styles.left}>
        <h1>LED Screen Simulator</h1>
      </div>

      <div className={styles.center}>
        <button
          className={styles.btn}
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={20} />
          <span>Undo</span>
        </button>

        <button
          className={styles.btn}
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
        >
          <Redo2 size={20} />
          <span>Redo</span>
        </button>

        <div className={styles.divider} />

        <button
          className={styles.btn}
          onClick={handleSave}
          title="Save Project"
        >
          <Save size={20} />
          <span>Save</span>
        </button>

        <button
          className={styles.btn}
          onClick={handleLoadClick}
          title="Load Project"
        >
          <Upload size={20} />
          <span>Load</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />

        <button
          className={styles.btn}
          onClick={handleShare}
          title="Copy Share Link"
        >
          {showShareToast ? <Check size={20} /> : <Share2 size={20} />}
          <span>{showShareToast ? "Copied!" : "Share"}</span>
        </button>

        <div className={styles.divider} />

        <button
          className={styles.btn}
          onClick={handleExportImage}
          disabled={isExportingImg || cabinets.length === 0}
          title="导出效果图 (PNG)"
        >
          <Camera size={20} />
          <span>{isExportingImg ? '导出中...' : '效果图'}</span>
        </button>

        {canViewProParams && (
          <button
            className={styles.btn}
            onClick={handleExportBom}
            disabled={cabinets.length === 0}
            title="导出物料清单 (CSV)"
          >
            <FileSpreadsheet size={20} />
            <span>物料清单</span>
          </button>
        )}

        <button
          className={styles.btn}
          onClick={openGallery}
          title="模板库"
        >
          <LayoutTemplate size={20} />
          <span>模板库</span>
        </button>

        <div className={styles.divider} />

        <button
          className={styles.btn}
          onClick={() => setViewMode(viewMode === "2d" ? "3d" : "2d")}
          title={`Switch to ${viewMode === "2d" ? "3D" : "2D"} View`}
        >
          <Box size={20} />
          <span>{viewMode === "2d" ? "3D" : "2D"}</span>
        </button>

        {canToggleProParams && (
          <button
            className={`${styles.btn} ${showProParams ? styles.active : ""}`}
            onClick={toggleProParams}
            title={showProParams ? "隐藏专业参数" : "显示专业参数（点距/功耗等）"}
          >
            {showProParams ? <Eye size={20} /> : <EyeOff size={20} />}
            <span>参数</span>
          </button>
        )}

        <div className={styles.divider} />

        <button
          className={styles.btn}
          onClick={() => setShowBatchDialog(true)}
          title="Batch Arrange"
        >
          <Grid3X3 size={20} />
          <span>Batch</span>
        </button>

        <div className={styles.divider} />

        <button
          className={styles.btn}
          onClick={handleGroup}
          disabled={selectedIds.length < 2}
          title="Group Selected (Ctrl+G)"
        >
          <Group size={20} />
          <span>Group</span>
        </button>

        <button
          className={styles.btn}
          onClick={handleUngroup}
          disabled={!isInGroup}
          title="Ungroup (Ctrl+Shift+G)"
        >
          <Ungroup size={20} />
          <span>Ungroup</span>
        </button>

        <div className={styles.divider} />

        <button
          className={styles.btn}
          onClick={() => {
            if (selectedIds.length > 0) {
              window.dispatchEvent(
                new KeyboardEvent("keydown", { key: "p", keyCode: 80 }),
              );
            }
          }}
          disabled={selectedIds.length === 0}
          title="Properties (P)"
        >
          <Settings size={20} />
          <span>Properties</span>
        </button>

        <div className={styles.divider} />

        <button
          className={`${styles.btn} ${styles.danger}`}
          onClick={handleDelete}
          disabled={selectedIds.length === 0}
          title="Delete Selected"
        >
          <Trash2 size={20} />
          <span>Delete</span>
        </button>
      </div>

      <div className={styles.right}>
        <div className={styles.statsContainer}>
          <div className={styles.statsRow}>
            {Object.entries(cabinetStats).map(
              ([type, count]) =>
                count > 0 && (
                  <span key={type} className={styles.statItem} title={type}>
                    {typeNames[type]} {count}
                  </span>
                ),
            )}
            {canViewProParams && showProParams && (
              <>
                <span className={styles.powerStat} title="Total Power">
                  ⚡ {totalPowerKW} kW
                </span>
                <span className={styles.pixelStat} title="Total Resolution">
                  📐 {totalPixels.width}×{totalPixels.height}
                </span>
              </>
            )}
          </div>
          <div className={styles.statsSummary}>
            Total: {cabinets.length} | Groups: {groups.size} | Selected:{" "}
            {selectedIds.length}
          </div>
        </div>
        <div className={styles.userInfo}>
          <span className={styles.userName}>{user?.name}</span>
          <span className={styles.userRole}>
            {user?.role === 'admin' ? '管理员' : user?.role === 'agent' ? '代理商' : '直客'}
          </span>
          <button className={styles.logoutBtn} onClick={logout} title="退出登录">
            <LogOut size={15} />
          </button>
        </div>
      </div>

      {showBatchDialog && (
        <div
          className={styles.dialogOverlay}
          onClick={() => setShowBatchDialog(false)}
        >
          <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
            <h3>Batch Arrange Cabinets</h3>

            <div className={styles.formGroup}>
              <label>Cabinet Type</label>
              <select
                value={batchConfig.definitionId || ""}
                onChange={(e) =>
                  setBatchConfig({
                    ...batchConfig,
                    definitionId: e.target.value,
                  })
                }
                className={styles.cabinetSelect}
              >
                <option value="">Select a cabinet...</option>
                {cabinetDefinitions.map((def) => (
                  <option key={def.id} value={def.id}>
                    {def.model} {def.pixelPitch} ({def.width}×{def.height}mm)
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Rows</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={batchConfig.rows}
                  onChange={(e) =>
                    setBatchConfig({
                      ...batchConfig,
                      rows: parseInt(e.target.value) || 1,
                    })
                  }
                />
              </div>

              <div className={styles.formGroup}>
                <label>Columns</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={batchConfig.columns}
                  onChange={(e) =>
                    setBatchConfig({
                      ...batchConfig,
                      columns: parseInt(e.target.value) || 1,
                    })
                  }
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label>Gap (mm)</label>
              <input
                type="number"
                min={0}
                value={batchConfig.gap}
                onChange={(e) =>
                  setBatchConfig({
                    ...batchConfig,
                    gap: parseInt(e.target.value) || 0,
                  })
                }
              />
            </div>

            <div className={styles.dialogActions}>
              <button
                className={styles.cancelBtn}
                onClick={() => setShowBatchDialog(false)}
              >
                Cancel
              </button>
              <button
                className={styles.confirmBtn}
                onClick={handleCreateBatch}
                disabled={!selectedDefinition}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
