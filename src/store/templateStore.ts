import { create } from 'zustand';
import { toPng } from 'html-to-image';
import { useCanvasStore } from './canvasStore';
import {
  fetchAllTemplates,
  upsertTemplate,
  removeTemplate,
  uploadThumbnail,
  type Template,
} from '@/services/templateService';

interface TemplateStore {
  templates: Template[];
  isGalleryOpen: boolean;
  isSaving: boolean;
  lastThumbError: string | null;   // 缩略图上传失败时的错误信息
  openGallery: () => void;
  closeGallery: () => void;
  loadTemplates: () => Promise<void>;
  saveAsTemplate: (name: string, description: string) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
}

export const useTemplateStore = create<TemplateStore>((set, get) => ({
  templates: [],
  isGalleryOpen: false,
  isSaving: false,
  lastThumbError: null,

  openGallery: () => {
    set({ isGalleryOpen: true });
    get().loadTemplates();
  },

  closeGallery: () => set({ isGalleryOpen: false }),

  loadTemplates: async () => {
    const templates = await fetchAllTemplates();
    set({ templates });
  },

  saveAsTemplate: async (name: string, description: string) => {
    set({ isSaving: true });
    try {
      const canvasState = useCanvasStore.getState();
      const projectData = canvasState.getSerializedData();
      const cabinetCount = canvasState.cabinets.length;

      // Generate a temporary id for the storage path
      const tempId = `tmpl-${Date.now()}`;

      // Generate thumbnail (best-effort — failure does not block the save)
      const el = document.querySelector('[data-export-canvas]') as HTMLElement | null;
      let thumbnailUrl: string | undefined;
      if (el) {
        try {
          const dataUrl = await toPng(el, {
            pixelRatio: 1,
            backgroundColor: '#0a1628',
            filter: (node) => {
              if (node instanceof HTMLElement && node.dataset.exportExclude === 'true') {
                return false;
              }
              return true;
            },
          });
          const blob = await (await fetch(dataUrl)).blob();
          thumbnailUrl = await uploadThumbnail(tempId, blob);
          set({ lastThumbError: null });
        } catch (thumbErr) {
          const msg = thumbErr instanceof Error ? thumbErr.message : String(thumbErr);
          console.warn('[TemplateStore] 截图上传失败（将跳过缩略图）:', thumbErr);
          set({ lastThumbError: msg });
        }
      }

      const saved = await upsertTemplate({
        id: tempId,
        name,
        description: description || undefined,
        thumbnailUrl,
        projectData,
        cabinetCount,
      });

      set((state) => ({ templates: [saved, ...state.templates] }));
    } finally {
      set({ isSaving: false });
    }
  },

  deleteTemplate: async (id: string) => {
    await removeTemplate(id);
    set((state) => ({ templates: state.templates.filter((t) => t.id !== id) }));
  },
}));
