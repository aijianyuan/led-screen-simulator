# LED Screen Simulator

LED显示屏箱体模拟搭建应用，支持2D拖拽拼接和3D弧形拼接效果。

## 功能特性

### 2D画布系统
- 画布缩放: 鼠标滚轮 (0.1x - 5x)
- 画布平移: 中键拖拽或 Shift+左键拖拽
- 250mm颗粒度自动吸附对齐
- 重置视图按钮
- **RAF优化**: 使用requestAnimationFrame确保拖拽丝滑流畅
- **CSS Transform**: 拖拽时使用CSS transform进行视觉反馈，大幅提升响应性

### 箱体类型
- 方形 500×500mm
- 长方形 500×1000mm
- 直角三角形 (直角边500mm)
- 1/4圆 (半径500mm)

### 操作功能
- 拖拽箱体从素材栏到画布
- 点击选择箱体 (Shift+点击多选)
- **框选**: 在空白区域拖拽创建选择框，框中的箱体可被批量选中
- 批量排列: 输入行列数自动生成箱体矩阵
- 组操作: Ctrl+G 创建组, Ctrl+Shift+G 解散组
- Delete 删除选中箱体
- **方向键微调**: ↑↓←→ 移动选中箱体 (250mm步长)
- **防重叠**: 箱体自动避免重叠，拖拽时自动找合适位置
- **撤销/重做**: Ctrl+Z 撤销, Ctrl+Y 重做 (最多50步历史)
- **复制粘贴**: Ctrl+C 复制选中, Ctrl+V 粘贴 (带250mm偏移)

### 导航功能
- **微缩全局视图**: 左侧底部小地图，显示所有箱体位置
- **快速定位**: 点击小地图跳转到对应区域
- **视口指示器**: 实时显示当前视图位置

### 状态管理
- Zustand 全局状态管理
- 自动保存到 localStorage (待实现)

## 技术栈
- React 18 + TypeScript
- Vite 构建工具
- Zustand 状态管理
- @dnd-kit 拖拽库
- Tailwind CSS 样式
- Three.js (3D功能待扩展)

## 开发命令

```bash
# 启动开发服务器
npm run dev

# 类型检查
npm run typecheck

# 运行测试
npm run test

# 构建生产版本
npm run build

# 预览生产构建
npm run preview
```

## 项目结构

```
src/
  components/
    Canvas/         # 画布组件 (缩放/平移)
    CabinetItem/    # 箱体渲染组件
    MaterialPanel/  # 素材栏
    Toolbar/        # 工具栏
  store/
    canvasStore.ts  # 状态管理
  types/
    cabinet.types.ts # 类型定义
  utils/
    gridUtils.ts    # 网格吸附工具
  constants/
    cabinets.ts     # 箱体规格常量
  __tests__/        # 测试文件
```

## 使用说明

1. 从左侧素材栏拖拽箱体到画布（精确放置到鼠标位置）
2. 箱体会自动吸附到250mm网格
3. 点击箱体选中，Shift+点击多选
4. 使用工具栏批量创建箱体矩阵
5. 在空白区域拖拽进行框选，或Shift+点击多选
6. 选中多个箱体后点击"Group"创建组
7. 中键或Shift+拖拽空白区域平移画布
8. 滚轮缩放画布
9. **复制粘贴**: 选中箱体后 Ctrl+C 复制，Ctrl+V 粘贴
10. **快速导航**: 点击左侧小地图快速跳转到指定区域
