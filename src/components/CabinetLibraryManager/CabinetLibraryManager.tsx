import React, { useState } from 'react';
import { useCabinetLibraryStore } from '@/store/cabinetLibraryStore';
import type { CabinetType } from '@/types';
import {
  PIXEL_PITCH_OPTIONS,
  ASSEMBLY_TYPE_OPTIONS,
  CONNECTOR_TYPE_OPTIONS,
  type CabinetDefinition,
} from '@/types/cabinet-library.types';
import { X, Plus, Edit2, Trash2, Save, CloudOff, Cloud, Loader } from 'lucide-react';
import styles from './CabinetLibraryManager.module.css';

interface FormData {
  model: string;
  pixelPitch: string;
  shape: CabinetType;
  width: number;
  height: number;
  power: number;
  resolutionWidth: number;
  resolutionHeight: number;
  assemblyTypes: string[];
  connectorType: string;
  color: string;
  maxArcAngle: number;
  weight: number;
  description: string;
}

const INITIAL_FORM_DATA: FormData = {
  model: '',
  pixelPitch: 'P2.9',
  shape: 'square',
  width: 500,
  height: 500,
  power: 150,
  resolutionWidth: 168,
  resolutionHeight: 168,
  assemblyTypes: ['flat'],
  connectorType: 'standard',
  color: '#3b82f6',
  maxArcAngle: 15,
  weight: 8,
  description: '',
};

// 预设颜色选项
const PRESET_COLORS = [
  '#3b82f6', // 蓝色
  '#10b981', // 绿色
  '#f59e0b', // 橙色
  '#ef4444', // 红色
  '#8b5cf6', // 紫色
  '#ec4899', // 粉色
  '#06b6d4', // 青色
  '#84cc16', // 黄绿色
  '#64748b', // 灰色
  '#000000', // 黑色
];

export const CabinetLibraryManager: React.FC = () => {
  const {
    definitions,
    isManagerOpen,
    editingDefinition,
    syncStatus,
    closeManager,
    startEditing,
    addDefinition,
    updateDefinition,
    deleteDefinition,
  } = useCabinetLibraryStore();

  const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');

  // 开始编辑现有箱体
  const handleEdit = (def: CabinetDefinition) => {
    startEditing(def);
    setFormData({
      model: def.model,
      pixelPitch: def.pixelPitch,
      shape: def.shape,
      width: def.width,
      height: def.height,
      power: def.power,
      resolutionWidth: def.resolution.width,
      resolutionHeight: def.resolution.height,
      assemblyTypes: def.assemblyTypes,
      connectorType: def.connectorType,
      color: def.color || '#3b82f6',
      maxArcAngle: def.maxArcAngle || 15,
      weight: def.weight || 8,
      description: def.description || '',
    });
  };

  // 开始添加新箱体
  const handleAddNew = () => {
    startEditing(null);
    setFormData(INITIAL_FORM_DATA);
  };

  // 保存表单
  const handleSave = async () => {
    setSaveError('');
    const definitionData = {
      model: formData.model,
      pixelPitch: formData.pixelPitch as any,
      shape: formData.shape,
      width: formData.width,
      height: formData.height,
      power: formData.power,
      resolution: {
        width: formData.resolutionWidth,
        height: formData.resolutionHeight,
      },
      assemblyTypes: formData.assemblyTypes as any,
      connectorType: formData.connectorType as any,
      color: formData.color,
      maxArcAngle: formData.maxArcAngle,
      weight: formData.weight,
      description: formData.description,
    };

    try {
      if (editingDefinition) {
        await updateDefinition(editingDefinition.id, definitionData);
      } else {
        await addDefinition(definitionData);
      }
      startEditing(null);
      setFormData(INITIAL_FORM_DATA);
    } catch {
      setSaveError('保存失败，请确认已以管理员身份登录');
    }
  };

  // 删除确认
  const handleDelete = (id: string) => {
    deleteDefinition(id);
    setShowDeleteConfirm(null);
  };

  // 切换拼装类型选择
  const toggleAssemblyType = (type: string) => {
    setFormData((prev) => ({
      ...prev,
      assemblyTypes: prev.assemblyTypes.includes(type)
        ? prev.assemblyTypes.filter((t) => t !== type)
        : [...prev.assemblyTypes, type],
    }));
  };

  if (!isManagerOpen) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>Cabinet Library Manager</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {syncStatus === 'loading' && <span style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:'#94a3b8' }}><Loader size={13} /> 同步中...</span>}
            {syncStatus === 'synced' && <span style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:'#34d399' }}><Cloud size={13} /> 已同步</span>}
            {syncStatus === 'error' && <span style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:'#f87171' }}><CloudOff size={13} /> 同步失败</span>}
            {syncStatus === 'offline' && <span style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:'#fbbf24' }}><CloudOff size={13} /> 离线模式</span>}
            <button className={styles.closeBtn} onClick={closeManager}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className={styles.content}>
          {/* 左侧列表 */}
          <div className={styles.listPanel}>
            <div className={styles.listHeader}>
              <h3>Cabinets ({definitions.length})</h3>
              <button className={styles.addBtn} onClick={handleAddNew}>
                <Plus size={16} />
                Add New
              </button>
            </div>
            
            <div className={styles.list}>
              {definitions.map((def) => (
                <div
                  key={def.id}
                  className={`${styles.listItem} ${
                    editingDefinition?.id === def.id ? styles.active : ''
                  }`}
                >
                  <div className={styles.itemInfo} onClick={() => handleEdit(def)}>
                    <div className={styles.itemHeader}>
                      <span 
                        className={styles.itemColorDot} 
                        style={{ backgroundColor: def.color || '#3b82f6' }}
                      />
                      <span className={styles.itemModel}>{def.model}</span>
                    </div>
                    <div className={styles.itemDetails}>
                      {def.pixelPitch} | {def.width}×{def.height}mm | {def.power}W
                    </div>
                  </div>
                  <div className={styles.itemActions}>
                    <button onClick={() => handleEdit(def)}>
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={() => setShowDeleteConfirm(def.id)}
                      className={styles.deleteBtn}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 右侧表单 */}
          <div className={styles.formPanel}>
            {editingDefinition !== undefined ? (
              <>
                <h3>{editingDefinition ? 'Edit Cabinet' : 'Add New Cabinet'}</h3>
                
                <div className={styles.form}>
                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Model Name *</label>
                      <input
                        type="text"
                        value={formData.model}
                        onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                        placeholder="e.g., MG9, Rubik"
                      />
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label>Pixel Pitch *</label>
                      <select
                        value={formData.pixelPitch}
                        onChange={(e) => setFormData({ ...formData, pixelPitch: e.target.value })}
                      >
                        {PIXEL_PITCH_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Shape *</label>
                      <select
                        value={formData.shape}
                        onChange={(e) => setFormData({ ...formData, shape: e.target.value as CabinetType })}
                      >
                        <option value="square">正方形 (Square)</option>
                        <option value="rectangle">长方形 (Rectangle)</option>
                        <option value="rightTriangle">直角三角形 (Right Triangle)</option>
                        <option value="triangle">等腰三角形 (Isosceles)</option>
                        <option value="quarterCircle">四分之一圆 (Quarter Circle)</option>
                      </select>
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label>Connector Type</label>
                      <select
                        value={formData.connectorType}
                        onChange={(e) => setFormData({ ...formData, connectorType: e.target.value })}
                      >
                        {CONNECTOR_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Width (mm)</label>
                      <input
                        type="number"
                        value={formData.width}
                        onChange={(e) => setFormData({ ...formData, width: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label>Height (mm)</label>
                      <input
                        type="number"
                        value={formData.height}
                        onChange={(e) => setFormData({ ...formData, height: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Power (W)</label>
                      <input
                        type="number"
                        value={formData.power}
                        onChange={(e) => setFormData({ ...formData, power: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label>Weight (kg)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={formData.weight}
                        onChange={(e) => setFormData({ ...formData, weight: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                  </div>

                  <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                      <label>Resolution Width (px)</label>
                      <input
                        type="number"
                        value={formData.resolutionWidth}
                        onChange={(e) => setFormData({ ...formData, resolutionWidth: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                    
                    <div className={styles.formGroup}>
                      <label>Resolution Height (px)</label>
                      <input
                        type="number"
                        value={formData.resolutionHeight}
                        onChange={(e) => setFormData({ ...formData, resolutionHeight: parseInt(e.target.value) || 0 })}
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label>Max Arc Angle (degrees)</label>
                    <input
                      type="number"
                      value={formData.maxArcAngle}
                      onChange={(e) => setFormData({ ...formData, maxArcAngle: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label>Assembly Types</label>
                    <div className={styles.checkboxGroup}>
                      {ASSEMBLY_TYPE_OPTIONS.map((opt) => (
                        <label key={opt.value} className={styles.checkbox}>
                          <input
                            type="checkbox"
                            checked={formData.assemblyTypes.includes(opt.value)}
                            onChange={() => toggleAssemblyType(opt.value)}
                          />
                          <span>{opt.icon} {opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label>Color</label>
                    <div className={styles.colorPicker}>
                      {PRESET_COLORS.map((color) => (
                        <button
                          key={color}
                          className={`${styles.colorOption} ${formData.color === color ? styles.colorActive : ''}`}
                          style={{ backgroundColor: color }}
                          onClick={() => setFormData({ ...formData, color })}
                          type="button"
                        />
                      ))}
                      <input
                        type="color"
                        value={formData.color}
                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                        className={styles.colorInput}
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <label>Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                    />
                  </div>
                </div>

                {saveError && (
                  <p style={{ color: '#f87171', fontSize: 12, margin: '0 0 8px' }}>{saveError}</p>
                )}
                <div className={styles.formActions}>
                  <button className={styles.cancelBtn} onClick={() => startEditing(null)}>
                    Cancel
                  </button>
                  <button
                    className={styles.saveBtn}
                    onClick={handleSave}
                    disabled={!formData.model || syncStatus === 'loading'}
                  >
                    <Save size={16} />
                    Save
                  </button>
                </div>
              </>
            ) : (
              <div className={styles.emptyState}>
                <p>Select a cabinet to edit or click "Add New" to create one</p>
              </div>
            )}
          </div>
        </div>

        {/* 删除确认对话框 */}
        {showDeleteConfirm && (
          <div className={styles.confirmDialog}>
            <p>Are you sure you want to delete this cabinet?</p>
            <div className={styles.confirmActions}>
              <button onClick={() => setShowDeleteConfirm(null)}>Cancel</button>
              <button 
                className={styles.confirmDeleteBtn}
                onClick={() => handleDelete(showDeleteConfirm)}
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
