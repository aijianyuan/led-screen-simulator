# AGENTS.md - LED显示屏箱体模拟搭建应用

## 项目概述
移动端/PC兼容的LED显示屏箱体模拟搭建应用，支持2D拖拽拼接和3D弧形拼接效果。

## 技术栈
- **框架**: React 18 + TypeScript
- **构建工具**: Vite
- **3D渲染**: Three.js + React Three Fiber
- **状态管理**: Zustand
- **样式**: Tailwind CSS
- **拖拽**: @dnd-kit

## 构建/开发命令

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview

# 类型检查
npm run typecheck

# 运行所有测试
npm run test

# 运行单个测试文件
npm run test -- src/components/Cabinet.test.tsx

# 运行特定测试（按名称）
npm run test -- -t "should snap to grid"

# 监听模式运行测试
npm run test -- --watch

# 代码检查
npm run lint

# 自动修复代码问题
npm run lint:fix

# 格式化代码
npm run format
```

## 代码风格规范

### 文件命名
- 组件文件: PascalCase (e.g., `CabinetPanel.tsx`)
- 工具文件: camelCase (e.g., `snapUtils.ts`)
- 类型定义: PascalCase + `.types.ts` (e.g., `cabinet.types.ts`)
- 样式文件: 与组件同名 + `.css` 或 `.module.css`

### 导入排序
```typescript
// 1. React/框架核心
import React, { useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';

// 2. 第三方库
import { useDrag } from '@dnd-kit/core';
import * as THREE from 'three';

// 3. 内部模块
import { useCabinetStore } from '@/store/cabinetStore';
import { snapToGrid } from '@/utils/gridUtils';

// 4. 类型定义
import type { Cabinet, CabinetType } from '@/types/cabinet.types';

// 5. 样式
import styles from './Cabinet.module.css';
```

### 类型规范
- 所有 Props 必须定义接口
- 避免 `any`，使用 `unknown` + 类型守卫
- 复杂类型抽离到 `.types.ts` 文件
- 使用枚举定义箱体类型

### 命名规范
- 组件: PascalCase
- 函数/变量: camelCase
- 常量: UPPER_SNAKE_CASE
- 布尔值: 使用 `is`, `has`, `should` 前缀
- 事件处理: `handle` 前缀 (e.g., `handleDragEnd`)

### 箱体类型常量
```typescript
const CABINET_TYPES = {
  SQUARE_500x500: { w: 500, h: 500, type: 'square' },
  RECT_500x1000: { w: 500, h: 1000, type: 'rectangle' },
  TRIANGLE_500: { w: 500, h: 500, type: 'triangle' },
  QUARTER_CIRCLE_500: { r: 500, type: 'quarterCircle' },
} as const;

const SNAP_GRID_SIZE = 250; // 最小吸附颗粒度
```

### 错误处理
- 使用 try-catch 处理拖拽异常
- 3D渲染错误边界包裹 Canvas
- 用户操作提供视觉反馈

### React 最佳实践
- 使用函数组件 + Hooks
- 复杂状态使用 useReducer 或 Zustand
- 拖拽性能优化: useMemo, useCallback
- 3D场景使用 useFrame 进行动画

### 文件结构
```
src/
  components/
    Canvas/           # 画布区域
    Cabinet/          # 箱体组件
    MaterialPanel/    # 素材栏
    Toolbar/          # 工具栏
  hooks/
    useSnapToGrid.ts  # 吸附逻辑
    useCabinetDrag.ts # 拖拽逻辑
  store/
    cabinetStore.ts   # 状态管理
  types/
    cabinet.types.ts  # 类型定义
  utils/
    gridUtils.ts      # 网格计算
    mathUtils.ts      # 几何计算
  constants/
    cabinets.ts       # 箱体规格常量
```

## 画布交互规范

### 视图控制
- 画布支持缩放: 鼠标滚轮 / 双指捏合 (0.1x - 5x)
- 画布支持平移: 空格键+拖拽 / 中键拖拽 / 双指滑动
- 缩放原点跟随鼠标指针位置
- 提供重置视图按钮 (恢复 1x 缩放，居中显示)

### 批量排列功能
```typescript
interface BatchArrangeConfig {
  cabinetType: CabinetType;
  rows: number;        // 行数
  columns: number;     // 列数
  startX: number;      // 起始X坐标
  startY: number;      // 起始Y坐标
  gap?: number;        // 箱体间隙 (默认 0)
}

// 批量创建后返回组ID，便于整体管理
const createBatchArrangement = (config: BatchArrangeConfig): string => groupId;
```

### 多选与组操作
- **单选**: 点击箱体
- **多选**: 
  - Shift+点击逐个选择
  - 框选: 拖拽空白区域形成选择框
  - Ctrl+A: 全选
- **组管理**:
  - 选中多个箱体后可创建组 (`Ctrl+G`)
  - 组整体可拖拽移动，内部保持相对位置
  - 双击组进入组编辑模式，可单独移动组内箱体
  - 组解散 (`Ctrl+Shift+G`) 保留当前位置

### 状态管理扩展
```typescript
interface CanvasState {
  zoom: number;                    // 当前缩放比例
  panOffset: { x: number; y: number }; // 平移偏移
  selectedIds: string[];           // 选中箱体ID列表
  groups: Map<string, Group>;      // 组信息
}
```

## 3D弧形拼接规范
- 弧形角度存储在 Cabinet 对象的 `arcAngle` 属性
- 相邻箱体沿拼接线旋转，使用 Three.js 的旋转矩阵
- 弧形预览: 实时渲染，60fps
- 碰撞检测: 旋转时检查箱体重叠

## 响应式断点
- Mobile: < 768px (触控优先)
- Tablet: 768px - 1024px
- Desktop: > 1024px (精确操作)

## 开发注意事项
1. 画布坐标系以毫米为单位，渲染时按比例缩放
2. 吸附逻辑在鼠标释放时触发，拖拽中显示预览
3. 3D模式切换时保留2D布局数据
4. 箱体删除需级联删除其弧形连接
5. 定期保存状态到 localStorage
