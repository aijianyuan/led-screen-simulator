import React, { useMemo, useCallback, useState } from "react";
import { Group, X, Link as LinkIcon } from "lucide-react";
import styles from "./ConnectionLines.module.css";

interface Connection {
  from: { x: number; y: number };
  to: { x: number; y: number };
  color: string;
  assemblyType?: string;
}

interface ConnectionLinesProps {
  cabinets: any[];
}

export const ConnectionLines: React.FC<ConnectionLinesProps> = ({
  cabinets,
}) => {
  const [visible, setVisible] = useState(false);

  const connections = useMemo(() => {
    const result: Connection[] = [];
    const processed = new Set<string>();

    cabinets.forEach((cabinet) => {
      // 跳过未组装类型或没有组的箱体
      if (
        !cabinet.assemblyType ||
        cabinet.assemblyType === "flat" ||
        !cabinet.groupId
      ) {
        return;
      }

      // 只处理每个箱体一次（避免重复）
      const key = `${cabinet.id}_processed`;
      if (processed.has(key)) return;

      processed.add(key);

      // 查找相邻箱体
      cabinets.forEach((other) => {
        // 同一个组内不绘制
        if (cabinet.groupId && other.groupId === cabinet.groupId) {
          return;
        }

        // 简单判断：两箱体是否相邻（右边缘靠近左边缘）
        const isRightNearLeft =
          Math.abs(
            cabinet.position.x + cabinet.dimensions.width - other.position.x,
          ) < 10;
        const isRightNearCenter =
          Math.abs(
            cabinet.position.x +
              cabinet.dimensions.width / 2 -
              (other.position.x + other.dimensions.width / 2),
          ) < 10;
        const isBottomNearTop =
          Math.abs(
            cabinet.position.y + cabinet.dimensions.height - other.position.y,
          ) < 10;

        // 只有符合条件之一就创建连接线
        if (isRightNearLeft || isRightNearCenter || isBottomNearTop) {
          const connection: Connection = {
            from: {
              x: cabinet.position.x + cabinet.dimensions.width / 2,
              y: cabinet.position.y + cabinet.dimensions.height / 2,
            },
            to: {
              x: other.position.x + other.dimensions.width / 2,
              y: other.position.y + other.dimensions.height / 2,
            },
            color: getAssemblyColor(cabinet.assemblyType),
            assemblyType: cabinet.assemblyType,
          };
          result.push(connection);
        }
      });
    });

    return result;
  }, [cabinets]);

  const getAssemblyColor = (type?: string): string => {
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

  const toggleVisible = useCallback(() => {
    setVisible((v) => !v);
  }, []);

  return (
    <div
      className={`${styles.panel} ${visible ? styles.visible : styles.hidden}`}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>
          <LinkIcon size={20} />
          <span>弧形拼接预览</span>
        </h2>
        <button
          className={styles.closeBtn}
          onClick={toggleVisible}
          aria-label="关闭"
        >
          <X size={20} />
        </button>
      </div>

      <div className={styles.content}>
        {connections.length === 0 ? (
          <div className={styles.empty}>
            <LinkIcon size={32} />
            <p>暂无弧形拼接连接</p>
          </div>
        ) : (
          <>
            <div className={styles.legend}>
              <div className={styles.legendItem}>
                <div
                  className={styles.legendMarker}
                  style={{ backgroundColor: getAssemblyColor("arc-left") }}
                />
                <span>左弧形 (arc-left)</span>
              </div>
              <div className={styles.legendItem}>
                <div
                  className={styles.legendMarker}
                  style={{ backgroundColor: getAssemblyColor("arc-right") }}
                />
                <span>右弧形 (arc-right)</span>
              </div>
              <div className={styles.legendItem}>
                <div
                  className={styles.legendMarker}
                  style={{ backgroundColor: getAssemblyColor("corner-left") }}
                />
                <span>左直角 (corner-left)</span>
              </div>
              <div className={styles.legendItem}>
                <div
                  className={styles.legendMarker}
                  style={{ backgroundColor: getAssemblyColor("corner-right") }}
                />
                <span>右直角 (corner-right)</span>
              </div>
            </div>

            <div className={styles.connectionsList}>
              {connections.map((conn, index) => (
                <div key={index} className={styles.connection}>
                  <div className={styles.connectionFrom}>
                    <div className={styles.cabinetInfo}>
                      <div>箱体 A</div>
                      <div>
                        ({conn.from.x.toFixed(0)}, {conn.from.y.toFixed(0)})
                      </div>
                    </div>
                  </div>
                  <div className={styles.connectionTo}>
                    <div className={styles.cabinetInfo}>
                      <div>箱体 B</div>
                      <div>
                        ({conn.to.x.toFixed(0)}, {conn.to.y.toFixed(0)})
                      </div>
                    </div>
                  </div>
                  <div className={styles.connectionType}>
                    <div
                      className={styles.connectionTypeLabel}
                      style={{ color: conn.color }}
                    >
                      {conn.assemblyType || "flat"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
