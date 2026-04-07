import React, { useState } from "react";
import {
  History,
  Clock,
  Calendar,
  FileText,
  MoreHorizontal,
  X,
  Square,
  Trash2,
  Move,
  Group,
  ClipboardCheck,
  Copy,
  Circle,
} from "lucide-react";
import styles from "./HistoryPanel.module.css";

interface HistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface HistoryItem {
  id: string;
  timestamp: Date;
  type: string;
  description: string;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  isOpen,
  onClose,
}) => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // 模拟历史数据
  const mockHistory: HistoryItem[] = [
    {
      id: "1",
      timestamp: new Date(Date.now() - 3600000 * 5),
      type: "add",
      description: "添加 Square-500x500 箱体",
    },
    {
      id: "2",
      timestamp: new Date(Date.now() - 3000000 * 2),
      type: "add",
      description: "添加 Rectangle-500x1000 箱体",
    },
    {
      id: "3",
      timestamp: new Date(Date.now() - 1800000 * 3),
      type: "delete",
      description: "删除 1 个箱体",
    },
    {
      id: "4",
      timestamp: new Date(Date.now() - 1200000),
      type: "move",
      description: "移动多个箱体",
    },
    {
      id: "5",
      timestamp: new Date(Date.now() - 60000),
      type: "group",
      description: "创建组 Group-001",
    },
    {
      id: "6",
      timestamp: new Date(Date.now() - 30000),
      type: "ungroup",
      description: "解散组 Group-001",
    },
    {
      id: "7",
      timestamp: new Date(Date.now() - 240000),
      type: "batch",
      description: "批量创建 3x2 矩形",
    },
  ];

  const handleSelectItem = (index: number) => {
    setSelectedIndex(index);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "add":
        return <Square size={14} />;
      case "delete":
        return <Trash2 size={14} />;
      case "move":
        return <Move size={14} />;
      case "group":
        return <Group size={14} />;
      case "ungroup":
        return <Group size={14} />;
      case "batch":
        return <Square size={14} />;
      case "paste":
        return <ClipboardCheck size={14} />;
      case "copy":
        return <Copy size={14} />;
      default:
        return <Circle size={14} />;
    }
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 1) return "刚刚";
    if (minutes < 60) return `${minutes}分钟前`;
    return `${Math.floor(minutes / 60)}小时${minutes % 60 === 1 ? "" : "s"}前`;
  };

  return (
    <div
      className={`${styles.panel} ${isOpen ? styles.visible : styles.hidden}`}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>
          <History size={20} />
          <span>操作历史</span>
        </h2>
        <button className={styles.closeBtn} onClick={onClose} aria-label="关闭">
          <X size={20} />
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.timeline}>
          {/* 时间轴 */}
          <div className={styles.timeMarkers}>
            {history.map((item, index) => (
              <div
                key={item.id}
                className={`${styles.timeMarker} ${selectedIndex === index ? styles.active : ""}`}
                onClick={() => handleSelectItem(index)}
                title={formatDate(item.timestamp)}
              >
                <div className={styles.markerIcon}>
                  {getTypeIcon(item.type)}
                </div>
              </div>
            ))}
          </div>
          {/* 历史条目 */}
          <div className={styles.historyItems}>
            {history.map((item, index) => (
              <div
                key={item.id}
                className={`${styles.historyItem} ${selectedIndex === index ? styles.selected : ""}`}
                onClick={() => handleSelectItem(index)}
              >
                <div className={styles.itemHeader}>
                  <div className={styles.itemIcon}>
                    {getTypeIcon(item.type)}
                  </div>
                  <div className={styles.itemType}>{item.type}</div>
                  <div className={styles.itemTime}>
                    <Clock size={12} />
                    <span>{formatDate(item.timestamp)}</span>
                  </div>
                </div>
                <div className={styles.itemDescription}>{item.description}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.footer}>
        <span className={styles.stats}>共 {history.length} 条操作</span>
      </div>
    </div>
  );
};
