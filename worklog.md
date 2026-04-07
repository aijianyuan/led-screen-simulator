## 2026-04-04 | 登录系统 + 导出功能

**完成**
- 修复登录/退出不刷新即生效的 Bug：根因是 React Rules of Hooks 违规——App.tsx 在 useState 之前做了 `if (!user) return <LoginModal />`，导致每次渲染 hook 数量不一致；将所有 hooks 移至函数顶部，条件渲染放在 return 前解决
- 实现效果图导出（PNG）：安装 `html-to-image`，对 Canvas div 打 `data-export-canvas` 属性，工具栏增加「效果图」按钮，导出时排除控制栏 UI 元素，pixelRatio=2 高清输出
- 实现物料清单导出（CSV）：按 definitionId 分组统计箱体数量/功耗，生成 UTF-8 BOM CSV（Excel 中文兼容），仅代理商可见「物料清单」按钮

**问题**
- html-to-image 对 CSS transform + SVG 的兼容性需在实际设备测试，若效果不理想可考虑替换为 dom-to-image-more

**解决**
- 无需额外配置，TypeScript 编译无错误
