import React, { useState, useCallback, useMemo } from "react";
import {
  X,
  HelpCircle,
  Globe,
  Copy,
  ClipboardCheck,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Grid3X3,
  Ruler,
  Square,
  Group,
  CornerUpLeft,
  CornerUpRight,
} from "lucide-react";
import styles from "./ShortcutPanel.module.css";

// 快捷键映射表
const SHORTCUTS = {
  delete: {
    keys: ["Delete", "Backspace"],
    label: "删除",
    icon: X,
    section: "编辑",
  },
  copy: {
    keys: ["c", "Control", "v"],
    label: "复制",
    icon: Copy,
    section: "编辑",
  },
  paste: {
    keys: ["c", "Control", "v"],
    label: "粘贴",
    icon: ClipboardCheck,
    section: "编辑",
  },
  undo: {
    keys: ["z", "Control", "z"],
    label: "撤销",
    icon: CornerUpLeft,
    section: "编辑",
  },
  redo: {
    keys: ["z", "y", "Control"],
    label: "重做",
    icon: CornerUpRight,
    section: "编辑",
  },
  selectAll: {
    keys: ["a", "Control"],
    label: "全选",
    icon: Square,
    section: "编辑",
  },
  group: {
    keys: ["g", "Control"],
    label: "创建组",
    icon: Group,
    section: "编辑",
  },
  ungroup: {
    keys: ["g", "Control", "Shift", "g"],
    label: "解散组",
    icon: Ruler,
    section: "编辑",
  },

  // 视图控制
  resetView: {
    keys: ["0", "r"],
    label: "重置视图",
    icon: RotateCcw,
    section: "视图",
  },
  zoomIn: {
    keys: ["+", "keypad-plus", "="],
    label: "放大",
    icon: ZoomIn,
    section: "视图",
  },
  zoomOut: {
    keys: ["-", "keypad-minus"],
    label: "缩小",
    icon: ZoomOut,
    section: "视图",
  },
  toggleGrid: {
    keys: ["g", "h"],
    label: "显示/隐藏网格",
    icon: Grid3X3,
    section: "视图",
  },
  toggleRuler: {
    keys: ["r", "i"],
    label: "切换标尺单位",
    icon: Ruler,
    section: "视图",
  },
  toggle3D: {
    keys: ["d", "d"],
    label: "切换2D/3D",
    icon: Globe,
    section: "视图",
  },
};

interface ShortcutPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutPanel: React.FC<ShortcutPanelProps> = ({
  isOpen,
  onClose,
}) => {
  const [visible, setVisible] = useState(false);

  const handleClose = useCallback(() => {
    setVisible(false);
    onClose();
  }, [onClose]);

  const toggleVisible = useCallback(() => {
    setVisible((v) => !v);
  }, []);

  const groupedShortcuts = React.useMemo(() => {
    const groups: Record<string, (typeof SHORTCUTS)[keyof typeof SHORTCUTS][]> =
      {};

    Object.entries(SHORTCUTS).forEach(([key, shortcut]) => {
      if (!groups[shortcut.section]) {
        groups[shortcut.section] = [];
      }
      groups[shortcut.section].push(shortcut);
    });

    return groups;
  }, []);

  return (
    <div
      className={`${styles.panel} ${visible ? styles.visible : styles.hidden}`}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>
          <HelpCircle size={20} />
          <span>快捷键提示</span>
        </h2>
        <button
          className={styles.closeBtn}
          onClick={handleClose}
          aria-label="关闭"
        >
          <X size={20} />
        </button>
      </div>

      <div className={styles.content}>
        {Object.entries(groupedShortcuts).map(([section, shortcuts]) => (
          <div key={section} className={styles.section}>
            <div className={styles.sectionTitle}>{section}</div>
            {shortcuts.map((shortcut, index) => (
              <div key={`${section}-${index}`} className={styles.shortcut}>
                <div className={styles.keys}>
                  {shortcut.keys.map((key, i) => (
                    <kbd key={i}>{key}</kbd>
                  ))}
                </div>
                <div className={styles.label}>{shortcut.label}</div>
                <div className={styles.description}>
                  {shortcut.keys.join(" + ")}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
