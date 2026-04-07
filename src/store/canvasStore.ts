import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type {
  Cabinet,
  Group,
  Position,
  BatchArrangeConfig,
  Dimensions,
} from "@/types/cabinet.types";
import { CABINET_TYPES } from "@/constants/cabinets";
import { snapToGrid } from "@/utils/gridUtils";
import {
  checkCollisionWithExisting,
  findNonOverlappingPosition,
} from "@/utils/collisionUtils";
import {
  serializeProject,
  deserializeProject,
  projectToJSON,
  projectFromJSON,
  projectToBase64,
  projectFromBase64,
  downloadFile,
  readFile,
  generateShareUrl,
  parseShareUrl,
  copyToClipboard,
  type SerializableProject,
} from "@/utils/saveUtils";
import { findAllConnections, type Connection } from "@/utils/edgeUtils";

type ArrowDirection = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";
type ViewMode = "2d" | "3d";

// 历史状态记录
interface HistoryState {
  cabinets: Cabinet[];
  groups: Map<string, Group>;
  selectedIds: string[];
}

interface CanvasStore {
  zoom: number;
  panOffset: Position;
  viewMode: ViewMode;
  showGrid: boolean;
  showProParams: boolean;
  rulerUnit: "mm" | "inch";
  cabinets: Cabinet[];
  groups: Map<string, Group>;
  selectedIds: string[];
  showAlignLines: boolean;
  alignLines: Array<{
    x: number;
    y: number;
    direction: "horizontal" | "vertical";
  }>;

  // 历史记录
  history: HistoryState[];
  historyIndex: number;
  canUndo: boolean;
  canRedo: boolean;

  setZoom: (zoom: number) => void;
  setPanOffset: (x: number, y: number) => void;
  setViewMode: (mode: ViewMode) => void;
  setShowGrid: (show: boolean) => void;
  toggleProParams: () => void;
  setRulerUnit: (unit: "mm" | "inch") => void;
  setAlignLines: (
    lines: Array<{
      x: number;
      y: number;
      direction: "horizontal" | "vertical";
    }>,
  ) => void;
  addCabinet: (cabinet: Cabinet) => void;
  removeCabinet: (id: string) => void;
  updateCabinet: (id: string, updates: Partial<Cabinet>) => void;
  selectCabinet: (id: string, multi?: boolean) => void;
  clearSelection: () => void;
  createGroup: (cabinetIds: string[]) => string;
  ungroup: (groupId: string) => void;
  createBatchArrangement: (config: BatchArrangeConfig) => string;
  moveCabinets: (
    ids: string[],
    deltaX: number,
    deltaY: number,
    allowOverlap?: boolean,
  ) => void;
  moveSelectedByArrow: (direction: ArrowDirection) => void;
  rotateSelected: () => void;
  flipSelected: (axis: 'x' | 'y') => void;
  selectCabinetsInArea: (area: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => void;
  moveCabinetsToPosition: (positions: Map<string, Position>) => void;
  setArcAngle: (id: string, angle: number) => void;
  undo: () => void;
  redo: () => void;
  getSerializedData: () => SerializableProject;
  loadSerializedData: (data: SerializableProject) => void;
  saveToFile: (filename?: string) => void;
  loadFromFile: (file: File) => Promise<void>;
  generateShareLink: () => Promise<string>;
  loadFromShareLink: (url?: string) => boolean;
  clipboard: Cabinet[];
  copySelected: () => void;
  paste: () => void;
  isDragging: boolean;
  dragDelta: Position;
  draggingIds: string[];
  setDragging: (isDragging: boolean, ids?: string[]) => void;
  setShowAlignLines: (show: boolean) => void;
  setDragDelta: (delta: Position) => void;

  // 连接状态
  connections: Connection[];
  recomputeConnections: () => void;

  // 吸附高亮
  snapHighlight: { cabinetId: string; edgeId: string } | null;
  setSnapHighlight: (v: { cabinetId: string; edgeId: string } | null) => void;
}

const cloneCabinets = (cabinets: Cabinet[]): Cabinet[] =>
  cabinets.map((c) => ({ ...c }));

const cloneGroups = (groups: Map<string, Group>): Map<string, Group> =>
  new Map(Array.from(groups.entries()).map(([k, v]) => [k, { ...v }]));

const recordHistory = (state: CanvasStore, set: any) => {
  if (state.historyIndex < state.history.length - 1) {
    // 如果当前不在历史记录末尾，截断后面的记录
    const newHistory = state.history.slice(0, state.historyIndex + 1);
    newHistory.push({
      cabinets: cloneCabinets(state.cabinets),
      groups: cloneGroups(state.groups),
      selectedIds: [...state.selectedIds],
    });

    // 限制历史记录最多50步
    if (newHistory.length > 50) {
      newHistory.shift();
    }

    set({
      history: newHistory,
      historyIndex: newHistory.length - 1,
      canUndo: true,
      canRedo: false,
    });
  } else {
    // 正常添加历史记录
    const newHistory = [
      ...state.history,
      {
        cabinets: cloneCabinets(state.cabinets),
        groups: cloneGroups(state.groups),
        selectedIds: [...state.selectedIds],
      },
    ];

    // 限制历史记录最多50步
    if (newHistory.length > 50) {
      newHistory.shift();
    }

    set({
      history: newHistory,
      historyIndex: newHistory.length - 1,
      canUndo: newHistory.length > 1,
      canRedo: false,
    });
  }
};

export const useCanvasStore = create<CanvasStore>()(
  devtools(
    (set, get) => ({
      zoom: 1,
      panOffset: { x: 0, y: 0 },
      viewMode: "2d",
      showGrid: true,
      showProParams: false,
      rulerUnit: "mm",
      cabinets: [],
      groups: new Map(),
      selectedIds: [],
      showAlignLines: true,
      alignLines: [],
      history: [],
      historyIndex: -1,
      canUndo: false,
      canRedo: false,

      setZoom: (zoom) => set({ zoom }),
      setPanOffset: (x, y) => set({ panOffset: { x, y } }),
      setViewMode: (mode) => set({ viewMode: mode }),
      setShowGrid: (show) => set({ showGrid: show }),
      toggleProParams: () => set((state) => ({ showProParams: !state.showProParams })),
      setRulerUnit: (unit) => set({ rulerUnit: unit }),
      setAlignLines: (lines) => set({ alignLines: lines }),

      addCabinet: (cabinet) => {
        recordHistory(get(), set);
        set((state) => {
          const newCabinets = [...state.cabinets, cabinet];
          return {
            cabinets: newCabinets,
            connections: findAllConnections(newCabinets),
          };
        });
      },

      removeCabinet: (id) => {
        recordHistory(get(), set);
        set((state) => {
          const newCabinets = state.cabinets.filter((c) => c.id !== id);
          return {
            cabinets: newCabinets,
            selectedIds: state.selectedIds.filter((sid) => sid !== id),
            connections: findAllConnections(newCabinets),
          };
        });
      },

      updateCabinet: (id, updates) => {
        recordHistory(get(), set);
        set((state) => ({
          cabinets: state.cabinets.map((c) =>
            c.id === id ? { ...c, ...updates } : c,
          ),
        }));
      },

      selectCabinet: (id, multi = false) =>
        set((state) => ({
          selectedIds: multi
            ? state.selectedIds.includes(id)
              ? state.selectedIds.filter((sid) => sid !== id)
              : [...state.selectedIds, id]
            : [id],
        })),

      clearSelection: () => set({ selectedIds: [] }),

      createGroup: (cabinetIds) => {
        recordHistory(get(), set);
        const groupId = `group-${Date.now()}`;
        const group: Group = {
          id: groupId,
          cabinetIds,
          name: `Group ${get().groups.size + 1}`,
        };
        set((state) => ({
          groups: new Map(state.groups).set(groupId, group),
          cabinets: state.cabinets.map((c) =>
            cabinetIds.includes(c.id) ? { ...c, groupId } : c,
          ),
        }));
        return groupId;
      },

      ungroup: (groupId) => {
        recordHistory(get(), set);
        set((state) => {
          const newGroups = new Map(state.groups);
          newGroups.delete(groupId);
          return {
            groups: newGroups,
            cabinets: state.cabinets.map((c) =>
              c.groupId === groupId ? { ...c, groupId: undefined } : c,
            ),
          };
        });
      },

      createBatchArrangement: (config) => {
        recordHistory(get(), set);
        const { cabinetType, rows, columns, startX, startY, gap = 0 } = config;
        const def = Object.values(CABINET_TYPES).find(
          (d) => d.type === cabinetType,
        );
        if (!def) throw new Error(`Unknown cabinet type: ${cabinetType}`);

        const newCabinets: Cabinet[] = [];
        const cabinetIds: string[] = [];

        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < columns; col++) {
            const id = `cabinet-${Date.now()}-${row}-${col}`;
            const x = snapToGrid(startX + col * (def.width + gap));
            const y = snapToGrid(startY + row * (def.height + gap));

            const cabinet: Cabinet = {
              id,
              type: cabinetType,
              position: { x, y },
              rotation: 0,
              dimensions: { width: def.width, height: def.height },
            };

            newCabinets.push(cabinet);
            cabinetIds.push(id);
          }
        }

        const groupId = `group-${Date.now()}`;
        const group: Group = {
          id: groupId,
          cabinetIds,
          name: `Batch ${rows}×${columns}`,
        };

        set((state) => ({
          cabinets: [
            ...state.cabinets,
            ...newCabinets.map((c) => ({ ...c, groupId })),
          ],
          groups: new Map(state.groups).set(groupId, group),
        }));

        return groupId;
      },

      moveCabinets: (ids, deltaX, deltaY, allowOverlap = false) => {
        recordHistory(get(), set);
        set((state) => {
          const updatedCabinets = [...state.cabinets];

          const plannedMoves = new Map<string, Position>();

          for (const cabinet of updatedCabinets) {
            if (!ids.includes(cabinet.id)) continue;

            const newPosition = {
              x: snapToGrid(cabinet.position.x + deltaX),
              y: snapToGrid(cabinet.position.y + deltaY),
            };

            plannedMoves.set(cabinet.id, newPosition);
          }

          if (!allowOverlap) {
            for (const cabinet of updatedCabinets) {
              if (!ids.includes(cabinet.id)) continue;

              const desiredPosition = plannedMoves.get(cabinet.id)!;

              const collisionWithStatic = checkCollisionWithExisting(
                cabinet,
                desiredPosition,
                updatedCabinets,
                ids,
              );

              if (collisionWithStatic) {
                const alternativePosition = findNonOverlappingPosition(
                  cabinet,
                  desiredPosition,
                  updatedCabinets,
                  ids,
                );

                if (alternativePosition) {
                  plannedMoves.set(cabinet.id, alternativePosition);
                } else {
                  plannedMoves.delete(cabinet.id);
                }
              }
            }

            const movingIds = Array.from(plannedMoves.keys());
            for (let i = 0; i < movingIds.length; i++) {
              for (let j = i + 1; j < movingIds.length; j++) {
                const id1 = movingIds[i];
                const id2 = movingIds[j];
                const cabinet1 = updatedCabinets.find((c) => c.id === id1)!;
                const cabinet2 = updatedCabinets.find((c) => c.id === id2)!;
                const pos1 = plannedMoves.get(id1)!;
                const pos2 = plannedMoves.get(id2)!;

                if (
                  checkCollisionWithExisting(
                    { ...cabinet1, position: pos1 },
                    pos1,
                    [{ ...cabinet2, position: pos2 }],
                    [],
                  )
                ) {
                  plannedMoves.delete(id2);
                }
              }
            }
          }

          return {
            cabinets: updatedCabinets.map((c) => {
              const newPosition = plannedMoves.get(c.id);
              if (!newPosition) return c;

              return {
                ...c,
                position: newPosition,
              };
            }),
          };
        });
      },

      moveSelectedByArrow: (direction) => {
        const { selectedIds, moveCabinets } = get();
        if (selectedIds.length === 0) return;

        const step = 250;
        let deltaX = 0;
        let deltaY = 0;

        switch (direction) {
          case "ArrowUp":
            deltaY = -step;
            break;
          case "ArrowDown":
            deltaY = step;
            break;
          case "ArrowLeft":
            deltaX = -step;
            break;
          case "ArrowRight":
            deltaX = step;
            break;
        }

        moveCabinets(selectedIds, deltaX, deltaY, false);
      },

      rotateSelected: () => {
        const { selectedIds } = get();
        if (selectedIds.length === 0) return;
        recordHistory(get(), set);
        set((state) => {
          const newCabinets = state.cabinets.map((c) =>
            selectedIds.includes(c.id)
              ? { ...c, rotation: ((c.rotation || 0) + 90) % 360 }
              : c,
          );
          return {
            cabinets: newCabinets,
            connections: findAllConnections(newCabinets),
          };
        });
      },

      flipSelected: (axis) => {
        const { selectedIds } = get();
        if (selectedIds.length === 0) return;
        recordHistory(get(), set);
        set((state) => {
          const newCabinets = state.cabinets.map((c) =>
            selectedIds.includes(c.id)
              ? axis === 'x'
                ? { ...c, flipX: !c.flipX }
                : { ...c, flipY: !c.flipY }
              : c,
          );
          return {
            cabinets: newCabinets,
            connections: findAllConnections(newCabinets),
          };
        });
      },

      selectCabinetsInArea: (area) => {
        set((state) => {
          const selectedIds: string[] = [];

          for (const cabinet of state.cabinets) {
            const cabinetLeft = cabinet.position.x;
            const cabinetRight = cabinet.position.x + cabinet.dimensions.width;
            const cabinetTop = cabinet.position.y;
            const cabinetBottom =
              cabinet.position.y + cabinet.dimensions.height;

            const areaLeft = area.x;
            const areaRight = area.x + area.width;
            const areaTop = area.y;
            const areaBottom = area.y + area.height;

            const isIntersecting = !(
              cabinetRight < areaLeft ||
              cabinetLeft > areaRight ||
              cabinetBottom < areaTop ||
              cabinetTop > areaBottom
            );

            if (isIntersecting) {
              selectedIds.push(cabinet.id);
            }
          }

          return { selectedIds };
        });
      },

      moveCabinetsToPosition: (positions) => {
        recordHistory(get(), set);
        set((state) => {
          // 获取所有正在移动的箱体ID
          const movingIds = Array.from(positions.keys());

          const updatedCabinets = state.cabinets.map((cabinet) => {
            const newPosition = positions.get(cabinet.id);
            if (!newPosition) return cabinet;

            const hasCollision = checkCollisionWithExisting(
              cabinet,
              newPosition,
              state.cabinets,
              movingIds,
            );

            if (hasCollision) {
              const alternativePosition = findNonOverlappingPosition(
                cabinet,
                newPosition,
                state.cabinets,
                movingIds, // 排除所有正在移动的箱体
              );

              if (alternativePosition) {
                return { ...cabinet, position: alternativePosition };
              }
              return cabinet;
            }

            return { ...cabinet, position: newPosition };
          });

          return {
            cabinets: updatedCabinets,
            connections: findAllConnections(updatedCabinets),
          };
        });
      },

      setArcAngle: (id, angle) => {
        set((state) => ({
          cabinets: state.cabinets.map((c) =>
            c.id === id ? { ...c, arcAngle: angle } : c,
          ),
        }));
      },

      undo: () => {
        const state = get();
        if (state.historyIndex <= 0) return;

        const newIndex = state.historyIndex - 1;
        const historyState = state.history[newIndex];

        set({
          cabinets: cloneCabinets(historyState.cabinets),
          groups: cloneGroups(historyState.groups),
          selectedIds: [...historyState.selectedIds],
          historyIndex: newIndex,
          canUndo: newIndex > 0,
          canRedo: true,
        });
      },

      redo: () => {
        const state = get();
        if (state.historyIndex >= state.history.length - 1) return;

        const newIndex = state.historyIndex + 1;
        const historyState = state.history[newIndex];

        set({
          cabinets: cloneCabinets(historyState.cabinets),
          groups: cloneGroups(historyState.groups),
          selectedIds: [...historyState.selectedIds],
          historyIndex: newIndex,
          canUndo: true,
          canRedo: newIndex < state.history.length - 1,
        });
      },

      getSerializedData: () => {
        const state = get();
        return serializeProject(
          state.cabinets,
          state.groups,
          state.zoom,
          state.panOffset,
        );
      },

      loadSerializedData: (data: SerializableProject) => {
        recordHistory(get(), set);
        const { cabinets, groups, zoom, panOffset } = deserializeProject(data);
        set({
          cabinets,
          groups,
          zoom,
          panOffset,
          selectedIds: [],
        });
      },

      saveToFile: (filename?: string) => {
        const data = get().getSerializedData();
        const json = projectToJSON(data);
        const defaultName = `led-project-${new Date().toISOString().split("T")[0]}.json`;
        downloadFile(json, filename || defaultName);
      },

      loadFromFile: async (file: File) => {
        try {
          const json = await readFile(file);
          const data = projectFromJSON(json);
          get().loadSerializedData(data);
        } catch (error) {
          console.error("Failed to load file:", error);
          throw new Error("Invalid project file");
        }
      },

      generateShareLink: async () => {
        const data = get().getSerializedData();
        const base64 = projectToBase64(data);
        const shareUrl = generateShareUrl(base64);
        await copyToClipboard(shareUrl);
        return shareUrl;
      },

      loadFromShareLink: (url?: string) => {
        const base64 = parseShareUrl(url);
        if (!base64) return false;

        try {
          const data = projectFromBase64(base64);
          get().loadSerializedData(data);
          return true;
        } catch (error) {
          console.error("Failed to load from share link:", error);
          return false;
        }
      },

      clipboard: [],

      copySelected: () => {
        const state = get();
        const selectedCabinets = state.cabinets.filter((c) =>
          state.selectedIds.includes(c.id),
        );

        // 深拷贝选中的箱体到剪贴板
        const clipboard = selectedCabinets.map((c) => ({ ...c }));
        set({ clipboard });
      },

      paste: () => {
        const state = get();
        if (state.clipboard.length === 0) return;

        recordHistory(get(), set);

        const offset = 250;
        const newCabinets: Cabinet[] = [];
        const newGroups = new Map(state.groups);
        const idMapping = new Map<string, string>();
        const groupIdMapping = new Map<string, string>();

        // 创建新的箱体和组
        state.clipboard.forEach((cabinet) => {
          // 生成新的箱体ID
          if (!idMapping.has(cabinet.id)) {
            idMapping.set(
              cabinet.id,
              `cabinet-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            );
          }

          // 如果有组，创建新组
          if (cabinet.groupId && !groupIdMapping.has(cabinet.groupId)) {
            const originalGroup = state.groups.get(cabinet.groupId);
            if (originalGroup) {
              const newGroupId = `group-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
              groupIdMapping.set(cabinet.groupId, newGroupId);
            }
          }
        });

        // 创建新箱体
        state.clipboard.forEach((cabinet) => {
          const newId = idMapping.get(cabinet.id)!;
          const newGroupId = cabinet.groupId
            ? groupIdMapping.get(cabinet.groupId)
            : undefined;

          newCabinets.push({
            ...cabinet,
            id: newId,
            position: {
              x: cabinet.position.x + offset,
              y: cabinet.position.y + offset,
            },
            groupId: newGroupId,
          });
        });

        // 创建新组
        groupIdMapping.forEach((newGroupId, originalGroupId) => {
          const originalGroup = state.groups.get(originalGroupId);
          if (originalGroup) {
            // 找出属于该组的新箱体ID
            const groupCabinetIds = state.clipboard
              .filter((c) => c.groupId === originalGroupId)
              .map((c) => idMapping.get(c.id)!);

            newGroups.set(newGroupId, {
              ...originalGroup,
              id: newGroupId,
              cabinetIds: groupCabinetIds,
            });
          }
        });

        set({
          cabinets: [...state.cabinets, ...newCabinets],
          groups: newGroups,
          selectedIds: newCabinets.map((c) => c.id),
        });
      },

      // Drag state
      isDragging: false,
      dragDelta: { x: 0, y: 0 },
      draggingIds: [],

      setDragging: (isDragging, ids = []) => {
        set({
          isDragging,
          draggingIds: ids,
          dragDelta: { x: 0, y: 0 },
          ...(!isDragging ? { snapHighlight: null } : {}),
        });
      },

      setShowAlignLines: (show: boolean) => set({ showAlignLines: show }),

      setDragDelta: (delta) => {
        set({ dragDelta: delta });
      },

      // 连接状态
      connections: [],

      recomputeConnections: () => {
        set((state) => ({
          connections: findAllConnections(state.cabinets),
        }));
      },

      // 吸附高亮
      snapHighlight: null,
      setSnapHighlight: (v) => set({ snapHighlight: v }),
    }),
    { name: "CanvasStore" },
  ),
);
