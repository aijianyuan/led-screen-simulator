import React, { useRef, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Grid, Environment } from "@react-three/drei";
import * as THREE from "three";
import { useCanvasStore } from "@/store";
import { useArcAssembly } from "@/hooks/useArcAssembly";
import type { Cabinet } from "@/types/cabinet.types";
import styles from "./Canvas3D.module.css";

// 箱体3D组件
const Cabinet3D: React.FC<{ cabinet: Cabinet; isSelected: boolean }> = ({
  cabinet,
  isSelected,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { calculateArcPosition, getCabinetGroup } = useArcAssembly();
  const groupCabinets = getCabinetGroup(cabinet.id);

  // 计算位置和旋转
  const { position, rotation } = calculateArcPosition(
    cabinet,
    0,
    groupCabinets || [],
  );

  // 根据箱体类型创建几何体
  const geometry = useMemo(() => {
    const { width, height } = cabinet.dimensions;
    const thickness = 25; // 箱体厚度 mm

    switch (cabinet.type) {
      case "square":
      case "rectangle":
        return new THREE.BoxGeometry(width, thickness, height);
      case "triangle": {
        // 创建直角三角形（使用ShapeGeometry）
        const triangleShape = new THREE.Shape();
        triangleShape.moveTo(0, 0);
        triangleShape.lineTo(width, 0);
        triangleShape.lineTo(0, height);
        triangleShape.lineTo(0, 0);
        const extrudeSettings = { depth: thickness, bevelEnabled: false };
        const geometry = new THREE.ExtrudeGeometry(
          triangleShape,
          extrudeSettings,
        );
        geometry.rotateX(-Math.PI / 2); // 旋转使其平躺在 XZ 平面上
        geometry.center(); // 中心化几何体
        return geometry;
      }
      case "quarterCircle": {
        // 创建1/4圆扇形（使用ShapeGeometry）
        const quarterCircleShape = new THREE.Shape();
        const radius = width;
        // 从 (radius, 0) 开始，顺时针画到 (0, radius)
        quarterCircleShape.moveTo(radius, 0);
        quarterCircleShape.lineTo(0, 0);
        quarterCircleShape.absarc(0, 0, radius, Math.PI / 2, Math.PI, false);
        quarterCircleShape.lineTo(0, radius);
        quarterCircleShape.lineTo(radius, 0);
        const extrudeSettings = { depth: thickness, bevelEnabled: false };
        const geometry = new THREE.ExtrudeGeometry(
          quarterCircleShape,
          extrudeSettings,
        );
        geometry.rotateX(-Math.PI / 2); // 旋转使其平躺在 XZ 平面上
        geometry.center(); // 中心化几何体
        return geometry;
      }
      default:
        return new THREE.BoxGeometry(width, thickness, height);
    }
  }, [cabinet]);

  // 根据箱体类型设置颜色
  const getColor = (cabinet: Cabinet) => {
    if (isSelected) return 0xff6b35; // 选中时橙色

    // 根据组装类型设置颜色
    switch (cabinet.assemblyType) {
      case "arc-left":
      case "arc-right":
        return 0x3b82f6; // 蓝色
      case "corner-left":
      case "corner-right":
        return 0x10b981; // 绿色
      default:
        return 0x6b7280; // 灰色
    }
  };

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      position={[position.x, position.y, position.z]}
      rotation={[rotation.x, rotation.y, rotation.z]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={getColor(cabinet)}
        metalness={0.3}
        roughness={0.4}
      />
      {isSelected && (
        <lineSegments>
          <wireframeGeometry args={[geometry]} />
          <lineBasicMaterial color="#ff6b35" linewidth={2} />
        </lineSegments>
      )}
    </mesh>
  );
};

// 3D场景组件
const Scene: React.FC = () => {
  const cabinets = useCanvasStore((state) => state.cabinets);
  const selectedIds = useCanvasStore((state) => state.selectedIds);

  return (
    <>
      {/* 环境光 */}
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <directionalLight position={[-10, 10, -5]} intensity={0.5} />

      {/* 地面网格 */}
      <Grid
        args={[10000, 100, 250, 250]}
        cellColor="#444444"
        sectionColor="#666666"
        position={[0, -0.5, 0]}
        infiniteGrid
      />

      {/* 渲染所有箱体 */}
      {cabinets.map((cabinet) => (
        <Cabinet3D
          key={cabinet.id}
          cabinet={cabinet}
          isSelected={selectedIds.includes(cabinet.id)}
        />
      ))}

      {/* 轨道控制器 */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={100}
        maxDistance={5000}
        maxPolarAngle={Math.PI / 2}
      />
    </>
  );
};

// Canvas3D 组件
export const Canvas3D: React.FC = () => {
  return (
    <div className={styles.canvas3DContainer}>
      <Canvas
        shadows
        camera={{
          position: [0, 1500, 2000],
          fov: 45,
          near: 1,
          far: 10000,
        }}
        gl={{ antialias: true }}
        className={styles.canvas3D}
      >
        <Environment preset="city" />
        <Scene />
      </Canvas>

      {/* 3D模式说明 */}
      <div className={styles.info}>
        <h3>3D 预览模式</h3>
        <ul>
          <li>
            <strong>左键拖拽:</strong> 旋转视角
          </li>
          <li>
            <strong>右键拖拽:</strong> 平移视图
          </li>
          <li>
            <strong>滚轮:</strong> 缩放
          </li>
          <li>
            <strong>弧形拼接:</strong> 箱体以连接边为中心向外张开形成弧形
          </li>
          <li>
            <strong>蓝色:</strong> 弧形拼接 (arc-left/right)
          </li>
          <li>
            <strong>绿色:</strong> 直角拼接 (corner-left/right)
          </li>
          <li>
            <strong>灰色:</strong> 平面拼接 (flat)
          </li>
          <li>
            <strong>⚡ 提示:</strong> 选中箱体后按 <code>P</code>{" "}
            键设置弧度和拼接类型
          </li>
        </ul>
      </div>
    </div>
  );
};
