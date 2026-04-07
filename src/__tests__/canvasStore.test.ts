import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useCanvasStore } from '@/store/canvasStore';
import type { Cabinet } from '@/types/cabinet.types';

describe('CanvasStore', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useCanvasStore());
    act(() => {
      result.current.cabinets = [];
      result.current.selectedIds = [];
      result.current.groups = new Map();
      result.current.zoom = 1;
      result.current.panOffset = { x: 0, y: 0 };
    });
  });

  describe('zoom', () => {
    it('should set zoom level', () => {
      const { result } = renderHook(() => useCanvasStore());
      
      act(() => {
        result.current.setZoom(2);
      });

      expect(result.current.zoom).toBe(2);
    });
  });

  describe('cabinet management', () => {
    it('should add cabinet', () => {
      const { result } = renderHook(() => useCanvasStore());
      
      const cabinet: Cabinet = {
        id: 'test-1',
        type: 'square',
        position: { x: 0, y: 0 },
        rotation: 0,
        dimensions: { width: 500, height: 500 },
      };

      act(() => {
        result.current.addCabinet(cabinet);
      });

      expect(result.current.cabinets).toHaveLength(1);
      expect(result.current.cabinets[0].id).toBe('test-1');
    });

    it('should remove cabinet', () => {
      const { result } = renderHook(() => useCanvasStore());
      
      const cabinet: Cabinet = {
        id: 'test-1',
        type: 'square',
        position: { x: 0, y: 0 },
        rotation: 0,
        dimensions: { width: 500, height: 500 },
      };

      act(() => {
        result.current.addCabinet(cabinet);
        result.current.removeCabinet('test-1');
      });

      expect(result.current.cabinets).toHaveLength(0);
    });

    it('should select cabinet', () => {
      const { result } = renderHook(() => useCanvasStore());
      
      act(() => {
        result.current.selectCabinet('cabinet-1');
      });

      expect(result.current.selectedIds).toContain('cabinet-1');
    });

    it('should multi-select with shift', () => {
      const { result } = renderHook(() => useCanvasStore());
      
      act(() => {
        result.current.selectCabinet('cabinet-1');
        result.current.selectCabinet('cabinet-2', true);
      });

      expect(result.current.selectedIds).toContain('cabinet-1');
      expect(result.current.selectedIds).toContain('cabinet-2');
      expect(result.current.selectedIds).toHaveLength(2);
    });
  });

  describe('batch arrangement', () => {
    it('should create batch arrangement', () => {
      const { result } = renderHook(() => useCanvasStore());
      
      act(() => {
        result.current.createBatchArrangement({
          cabinetType: 'square',
          rows: 2,
          columns: 3,
          startX: 0,
          startY: 0,
          gap: 0,
        });
      });

      expect(result.current.cabinets).toHaveLength(6);
      expect(result.current.groups.size).toBe(1);
    });
  });
});
