import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { CabinetDefinition, CabinetLibraryFilter } from '@/types/cabinet-library.types';
import { DEFAULT_CABINET_LIBRARY } from '@/types/cabinet-library.types';
import {
  fetchAllDefinitions,
  upsertDefinition,
  removeDefinition,
} from '@/services/cabinetLibraryService';

export type SyncStatus = 'idle' | 'loading' | 'synced' | 'error' | 'offline';

interface CabinetLibraryStore {
  definitions: CabinetDefinition[];
  filter: CabinetLibraryFilter;
  isManagerOpen: boolean;
  editingDefinition: CabinetDefinition | null;
  syncStatus: SyncStatus;

  // 从 Supabase 加载数据（应用启动时调用）
  initFromSupabase: () => Promise<void>;

  setFilter: (filter: Partial<CabinetLibraryFilter>) => void;
  addDefinition: (definition: Omit<CabinetDefinition, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateDefinition: (id: string, updates: Partial<CabinetDefinition>) => Promise<void>;
  deleteDefinition: (id: string) => Promise<void>;
  openManager: () => void;
  closeManager: () => void;
  startEditing: (definition: CabinetDefinition | null) => void;
  getFilteredDefinitions: () => CabinetDefinition[];
}

export const useCabinetLibraryStore = create<CabinetLibraryStore>()(
  devtools(
    (set, get) => ({
      definitions: [...DEFAULT_CABINET_LIBRARY],
      filter: {
        searchQuery: '',
        pixelPitch: 'all',
        shape: 'all',
        assemblyType: 'all',
      },
      isManagerOpen: false,
      editingDefinition: null,
      syncStatus: 'idle',

      initFromSupabase: async () => {
        set({ syncStatus: 'loading' });
        try {
          const remote = await fetchAllDefinitions();
          if (remote.length > 0) {
            // Supabase 有数据：以 Supabase 为唯一数据源
            set({ definitions: remote, syncStatus: 'synced' });
          } else {
            // Supabase 为空（首次使用）：把内置默认数据全量推上去
            await Promise.all(DEFAULT_CABINET_LIBRARY.map(upsertDefinition));
            set({ syncStatus: 'synced' });
            // 保持本地显示默认数据，不需要额外 set definitions
          }
        } catch {
          // 网络不通时降级到内置默认数据，不清空已有本地数据
          set({ syncStatus: 'offline' });
        }
      },

      setFilter: (filter) => {
        set((state) => ({ filter: { ...state.filter, ...filter } }));
      },

      addDefinition: async (definition) => {
        const newDef: CabinetDefinition = {
          ...definition,
          id: `cab-def-${Date.now()}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ definitions: [...state.definitions, newDef] }));
        try {
          await upsertDefinition(newDef);
          set({ syncStatus: 'synced' });
        } catch {
          set({ syncStatus: 'error' });
        }
      },

      updateDefinition: async (id, updates) => {
        set((state) => ({
          definitions: state.definitions.map((def) =>
            def.id === id
              ? { ...def, ...updates, updatedAt: new Date().toISOString() }
              : def
          ),
        }));
        const updated = get().definitions.find((d) => d.id === id);
        if (updated) {
          try {
            await upsertDefinition(updated);
            set({ syncStatus: 'synced' });
          } catch {
            set({ syncStatus: 'error' });
          }
        }
      },

      deleteDefinition: async (id) => {
        set((state) => ({
          definitions: state.definitions.filter((def) => def.id !== id),
        }));
        try {
          await removeDefinition(id);
          set({ syncStatus: 'synced' });
        } catch {
          set({ syncStatus: 'error' });
        }
      },

      openManager: () => { set({ isManagerOpen: true }); },
      closeManager: () => { set({ isManagerOpen: false, editingDefinition: null }); },
      startEditing: (definition) => { set({ editingDefinition: definition }); },

      getFilteredDefinitions: () => {
        const { definitions, filter } = get();
        return definitions.filter((def) => {
          if (filter.searchQuery) {
            const query = filter.searchQuery.toLowerCase();
            const matchModel = def.model.toLowerCase().includes(query);
            const matchDesc = def.description?.toLowerCase().includes(query);
            const matchPitch = def.pixelPitch.toLowerCase().includes(query);
            if (!matchModel && !matchDesc && !matchPitch) return false;
          }
          if (filter.pixelPitch && filter.pixelPitch !== 'all') {
            if (def.pixelPitch !== filter.pixelPitch) return false;
          }
          if (filter.shape && filter.shape !== 'all') {
            if (def.shape !== filter.shape) return false;
          }
          if (filter.assemblyType && filter.assemblyType !== 'all') {
            if (!def.assemblyTypes.includes(filter.assemblyType)) return false;
          }
          return true;
        });
      },
    }),
    { name: 'CabinetLibraryStore' }
  )
);
