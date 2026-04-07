import React, { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { useCabinetLibraryStore } from '@/store/cabinetLibraryStore';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { MiniMap } from '@/components/MiniMap';
import { CabinetLibraryManager } from '@/components/CabinetLibraryManager';
import { Settings, Search } from 'lucide-react';
import type { CabinetDefinition } from '@/types/cabinet-library.types';
import styles from './MaterialPanel.module.css';

interface DraggableCabinetProps {
  definition: CabinetDefinition;
}

const DraggableCabinet: React.FC<DraggableCabinetProps> = ({ definition }) => {
  const { canViewProParams } = useRoleAccess();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `draggable-${definition.id}`,
    data: { 
      type: definition.shape,
      definition: definition,
    },
  });

  const shapeIcons: Record<string, string> = {
    square: '□',
    rectangle: '▭',
    triangle: '△',
    quarterCircle: '◜',
    rightTriangle: '◺',
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`${styles.cabinetItem} ${isDragging ? styles.dragging : ''}`}
    >
      <div 
        className={styles.cabinetPreview} 
        style={{ backgroundColor: definition.color || '#3b82f6' }}
      >
        <span className={styles.shapeIcon}>{shapeIcons[definition.shape]}</span>
      </div>
      <div className={styles.cabinetInfo}>
        <span className={styles.cabinetModel}>{definition.model}</span>
        <span className={styles.cabinetSpecs}>
          {canViewProParams && `${definition.pixelPitch} | `}{definition.width}×{definition.height}mm
        </span>
        {canViewProParams && (
          <span className={styles.cabinetDetails}>
            {definition.power}W | {definition.resolution.width}×{definition.resolution.height}px
          </span>
        )}
      </div>
    </div>
  );
};

export const MaterialPanel: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showManager, setShowManager] = useState(false);
  const { filter, setFilter, openManager } = useCabinetLibraryStore();
  const { canManageCabinets } = useRoleAccess();

  // 获取筛选后的箱体列表
  const filteredDefinitions = useCabinetLibraryStore((state) => state.getFilteredDefinitions());

  const handleOpenManager = () => {
    openManager();
    setShowManager(true);
  };

  return (
    <>
      <div className={`${styles.panel} ${isExpanded ? styles.expanded : styles.collapsed}`}>
        <div className={styles.header} onClick={() => setIsExpanded(!isExpanded)}>
          <h3>Cabinets</h3>
          <div className={styles.headerActions}>
            {canManageCabinets && (
            <button
              className={styles.manageBtn}
              onClick={(e) => {
                e.stopPropagation();
                handleOpenManager();
              }}
              title="Manage Cabinet Library"
            >
              <Settings size={16} />
            </button>
            )}
            <span className={styles.toggle}>{isExpanded ? '◀' : '▶'}</span>
          </div>
        </div>
        
        {isExpanded && (
          <div className={styles.content}>
            {/* 搜索栏 */}
            <div className={styles.searchSection}>
              <div className={styles.searchBox}>
                <Search size={16} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Search model, pitch..."
                  value={filter.searchQuery}
                  onChange={(e) => setFilter({ searchQuery: e.target.value })}
                  className={styles.searchInput}
                />
              </div>
              
              {/* 筛选器 */}
              <div className={styles.filters}>
                <select
                  value={filter.pixelPitch}
                  onChange={(e) => setFilter({ pixelPitch: e.target.value as any })}
                  className={styles.filterSelect}
                >
                  <option value="all">All Pitches</option>
                  <option value="P0.9">P0.9</option>
                  <option value="P1.2">P1.2</option>
                  <option value="P1.5">P1.5</option>
                  <option value="P1.9">P1.9</option>
                  <option value="P2.5">P2.5</option>
                  <option value="P2.9">P2.9</option>
                  <option value="P3.9">P3.9</option>
                  <option value="P4.8">P4.8</option>
                </select>
                
                <select
                  value={filter.shape}
                  onChange={(e) => setFilter({ shape: e.target.value as any })}
                  className={styles.filterSelect}
                >
                  <option value="all">全部形状</option>
                  <option value="square">正方形</option>
                  <option value="rectangle">长方形</option>
                  <option value="rightTriangle">直角三角形</option>
                  <option value="triangle">等腰三角形</option>
                  <option value="quarterCircle">四分之一圆</option>
                </select>
              </div>
              
              {/* 结果计数 */}
              <div className={styles.resultCount}>
                Showing {filteredDefinitions.length} cabinets
              </div>
            </div>

            {/* 箱体列表 */}
            <div className={styles.section}>
              <h4>Drag to Canvas</h4>
              <div className={styles.cabinetList}>
                {filteredDefinitions.length > 0 ? (
                  filteredDefinitions.map((def) => (
                    <DraggableCabinet key={def.id} definition={def} />
                  ))
                ) : (
                  <div className={styles.emptyState}>
                    No cabinets found
                  </div>
                )}
              </div>
            </div>
            
            <MiniMap />
          </div>
        )}
      </div>
      
      {showManager && <CabinetLibraryManager />}
    </>
  );
};
