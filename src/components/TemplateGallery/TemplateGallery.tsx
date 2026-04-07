import React, { useEffect, useState } from 'react';
import { X, Trash2, BookmarkPlus, LayoutTemplate } from 'lucide-react';
import { useTemplateStore } from '@/store/templateStore';
import { useCanvasStore } from '@/store';
import { useUserStore } from '@/store/userStore';
import type { Template } from '@/services/templateService';
import styles from './TemplateGallery.module.css';

export const TemplateGallery: React.FC = () => {
  const { templates, isGalleryOpen, isSaving, lastThumbError, closeGallery, loadTemplates, saveAsTemplate, deleteTemplate } =
    useTemplateStore();
  const loadSerializedData = useCanvasStore((s) => s.loadSerializedData);
  const user = useUserStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveDesc, setSaveDesc] = useState('');
  const [saveError, setSaveError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (isGalleryOpen) loadTemplates();
  }, [isGalleryOpen, loadTemplates]);

  if (!isGalleryOpen) return null;

  const handleLoad = (template: Template) => {
    loadSerializedData(template.projectData);
    closeGallery();
  };

  const handleSaveSubmit = async () => {
    if (!saveName.trim()) {
      setSaveError('模板名称不能为空');
      return;
    }
    setSaveError('');
    try {
      await saveAsTemplate(saveName.trim(), saveDesc.trim());
      setSaveName('');
      setSaveDesc('');
      setShowSaveDialog(false);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setSaveError(`保存失败：${msg}`);
      console.error('[TemplateGallery] saveAsTemplate error:', e);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteId) return;
    await deleteTemplate(confirmDeleteId);
    setConfirmDeleteId(null);
  };

  return (
    <div className={styles.overlay} onClick={closeGallery}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <LayoutTemplate size={20} />
            <h2>模板库</h2>
          </div>
          <div className={styles.headerRight}>
            {isAdmin && (
              <button
                className={styles.saveTemplateBtn}
                onClick={() => setShowSaveDialog(true)}
                disabled={isSaving}
                title="将当前画布存为模板"
              >
                <BookmarkPlus size={16} />
                <span>{isSaving ? '保存中...' : '存为模板'}</span>
              </button>
            )}
            <button className={styles.closeBtn} onClick={closeGallery}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Save dialog (inline) */}
        {showSaveDialog && (
          <div className={styles.saveDialog}>
            <h3>存为新模板</h3>
            <div className={styles.formGroup}>
              <label>模板名称 *</label>
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="例：3×4 矩形满拼"
                autoFocus
              />
            </div>
            <div className={styles.formGroup}>
              <label>描述（可选）</label>
              <input
                type="text"
                value={saveDesc}
                onChange={(e) => setSaveDesc(e.target.value)}
                placeholder="简要说明用途或特点"
              />
            </div>
            {saveError && <p className={styles.error}>{saveError}</p>}
            {lastThumbError && !saveError && (
              <p className={styles.thumbWarn}>⚠ 缩略图上传失败（模板数据已保存）：{lastThumbError}</p>
            )}
            <div className={styles.saveDialogActions}>
              <button
                className={styles.cancelBtn}
                onClick={() => { setShowSaveDialog(false); setSaveError(''); }}
              >
                取消
              </button>
              <button
                className={styles.confirmBtn}
                onClick={handleSaveSubmit}
                disabled={isSaving}
              >
                {isSaving ? '保存中...' : '确认保存'}
              </button>
            </div>
          </div>
        )}

        {/* Grid */}
        <div className={styles.body}>
          {templates.length === 0 ? (
            <div className={styles.empty}>
              <LayoutTemplate size={48} opacity={0.3} />
              <p>暂无模板</p>
              {isAdmin && <p className={styles.emptyHint}>在画布上拼好造型后，点击「存为模板」保存</p>}
            </div>
          ) : (
            <div className={styles.grid}>
              {templates.map((template) => (
                <div key={template.id} className={styles.card}>
                  <div className={styles.thumbnail}>
                    {template.thumbnailUrl ? (
                      <img src={template.thumbnailUrl} alt={template.name} />
                    ) : (
                      <div className={styles.thumbnailPlaceholder}>
                        <LayoutTemplate size={32} opacity={0.3} />
                      </div>
                    )}
                  </div>
                  <div className={styles.cardBody}>
                    <div className={styles.cardName}>{template.name}</div>
                    {template.description && (
                      <div className={styles.cardDesc}>{template.description}</div>
                    )}
                    <div className={styles.cardMeta}>{template.cabinetCount} 个模块</div>
                    <div className={styles.cardActions}>
                      <button className={styles.loadBtn} onClick={() => handleLoad(template)}>
                        加载
                      </button>
                      {isAdmin && (
                        <button
                          className={styles.deleteBtn}
                          onClick={() => setConfirmDeleteId(template.id)}
                          title="删除模板"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Delete confirm dialog */}
        {confirmDeleteId && (
          <div className={styles.confirmOverlay} onClick={() => setConfirmDeleteId(null)}>
            <div className={styles.confirmDialog} onClick={(e) => e.stopPropagation()}>
              <p>确认删除该模板？此操作不可撤销。</p>
              <div className={styles.confirmActions}>
                <button onClick={() => setConfirmDeleteId(null)}>取消</button>
                <button className={styles.confirmDeleteBtn} onClick={handleDeleteConfirm}>
                  删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
