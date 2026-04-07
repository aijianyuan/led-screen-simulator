import React from "react";
import * as THREE from "three";
import { useCanvasStore } from "@/store";
import type { Cabinet } from "@/types/cabinet.types";

// 弧形拼接计算 Hook
export const useArcAssembly = () => {
  const cabinets = useCanvasStore((state) => state.cabinets);
  const groups = useCanvasStore((state) => state.groups);

  // 计算弧形拼接后的位置和旋转
  const calculateArcPosition = React.useCallback(
    (cabinet: Cabinet, _index: number, groupCabinets: Cabinet[]) => {
      if (groupCabinets.length <= 1 || cabinet.assemblyType === "flat") {
        return {
          position: {
            x: cabinet.position.x,
            y: 25,
            z: cabinet.position.y,
          },
          rotation: new THREE.Euler(0, 0, 0),
        };
      }

      // 每块箱体的弧度设置（默认 10 度）
      const arcAnglePerCabinet = cabinet.arcAngle || 10;

      // 计算箱体在组中的索引位置
      const cabinetIndex = groupCabinets.findIndex((c) => c.id === cabinet.id);

      // 判断是否为转角类型（corner-left 或 corner-right）
      const isCornerType = cabinet.assemblyType?.startsWith("corner");

      // 转角拼接逻辑（两个箱体形成固定角度）
      if (isCornerType) {
        // 转角角度固定为 90 度
        const cornerAngle = 90;
        const direction = cabinet.assemblyType?.includes("left") ? -1 : 1;

        // 确保箱体按 x 坐标排序
        const sortedCabinets = [...groupCabinets].sort(
          (a, b) => a.position.x - b.position.x,
        );
        const actualCabinetIndex = sortedCabinets.findIndex(
          (c) => c.id === cabinet.id,
        );

        if (actualCabinetIndex === 0) {
          // 第一个箱体：保持原位置，不旋转
          return {
            position: {
              x: cabinet.position.x,
              y: 25,
              z: cabinet.position.y,
            },
            rotation: new THREE.Euler(0, 0, 0),
          };
        } else {
          // 第二个箱体：围绕第一个箱体的右边缘中心旋转
          const firstCabinet = sortedCabinets[0];
          const secondCabinet = cabinet;

          // 计算第一个箱体的右边缘中心点
          const firstWidth = firstCabinet.dimensions.width;
          const firstHeight = firstCabinet.dimensions.height;
          const pivotX = firstCabinet.position.x + firstWidth;
          const pivotZ = firstCabinet.position.y + firstHeight / 2;

          // 计算第二个箱体当前的中心点
          const secondCenterX =
            secondCabinet.position.x + secondCabinet.dimensions.width / 2;
          const secondCenterZ =
            secondCabinet.position.y + secondCabinet.dimensions.height / 2;

          // 计算第二个箱体中心相对于旋转中心的偏移
          const offsetX = secondCenterX - pivotX;
          const offsetZ = secondCenterZ - pivotZ;

          // 旋转角度（负号表示顺时针）
          const angleRad = -direction * cornerAngle * (Math.PI / 180);

          // 应用旋转公式
          // x' = x * cos(θ) - z * sin(θ)
          // z' = x * sin(θ) + z * cos(θ)
          const rotatedOffsetX =
            offsetX * Math.cos(angleRad) - offsetZ * Math.sin(angleRad);
          const rotatedOffsetZ =
            offsetX * Math.sin(angleRad) + offsetZ * Math.cos(angleRad);

          // 计算旋转后的新位置
          const newCenterX = pivotX + rotatedOffsetX;
          const newCenterZ = pivotZ + rotatedOffsetZ;

          // 转换为左上角坐标（Three.js 中使用）
          const secondWidth = secondCabinet.dimensions.width;
          const secondHeight = secondCabinet.dimensions.height;
          const newX = newCenterX - secondWidth / 2;
          const newZ = newCenterZ - secondHeight / 2;

          return {
            position: { x: newX, y: 25, z: newZ },
            rotation: new THREE.Euler(
              0,
              -direction * cornerAngle * (Math.PI / 180),
              0,
            ),
          };
        }
      }

      // 弧形拼接逻辑（多个箱体向外张开）
      const direction = cabinet.assemblyType?.includes("left") ? -1 : 1;

      // 计算总弧度
      // 对于 n 个箱体，相邻箱体之间有 (n-1) 个夹角
      // 每个夹角 = arcAnglePerCabinet
      // 总弧度 = arcAnglePerCabinet * (n-1)
      const totalArcAngle = arcAnglePerCabinet * (groupCabinets.length - 1);

      // 计算中心角度（以中心箱体为基准，如果是偶数则取中间两个之间的中心）
      const centerAngle = totalArcAngle / 2;

      // 计算当前箱体的旋转角度
      // 箱体向外张开，远离中心轴
      // 相对于中心轴的偏移 = (当前索引 - 中心索引) * arcAnglePerCabinet
      const centerIndex = (groupCabinets.length - 1) / 2;
      const rotationAngle =
        (cabinetIndex - centerIndex) * arcAnglePerCabinet * direction;

      // 弧形半径（根据箱体尺寸调整）
      // 半径越大，弧形越平缓
      const radius = 5000;

      // 计算弧形位置（沿圆弧分布）
      // 起始角度 = -centerAngle * direction（第一个箱体的角度）
      const startAngle = -centerAngle * (Math.PI / 180);
      // 当前箱体的角度（累加）
      const currentAngle =
        startAngle +
        (cabinetIndex * arcAnglePerCabinet * direction * Math.PI) / 180;

      // 圆弧中心点
      const centerX = groupCabinets[0].position.x;
      const centerZ = groupCabinets[0].position.y + radius;

      // 计算箱体在圆弧上的位置
      const x = centerX + radius * Math.sin(currentAngle);
      const z = centerZ - radius * Math.cos(currentAngle);

      return {
        position: { x, y: 25, z },
        rotation: new THREE.Euler(0, -rotationAngle * (Math.PI / 180), 0),
      };
    },
    [],
  );

  // 获取箱体所属的组
  const getCabinetGroup = React.useCallback(
    (cabinetId: string): Cabinet[] | null => {
      const cabinet = cabinets.find((c) => c.id === cabinetId);
      if (!cabinet?.groupId) return null;

      const group = groups.get(cabinet.groupId);
      if (!group) return null;

      return group.cabinetIds
        .map((id) => cabinets.find((c) => c.id === id))
        .filter((c): c is Cabinet => c !== undefined);
    },
    [cabinets, groups],
  );

  // 检查箱体是否参与弧形拼接
  const isArcAssembly = React.useCallback(
    (cabinet: Cabinet): boolean => {
      if (!cabinet.assemblyType || cabinet.assemblyType === "flat") {
        return false;
      }

      const groupCabinets = getCabinetGroup(cabinet.id);
      return !!groupCabinets && groupCabinets.length > 1;
    },
    [getCabinetGroup],
  );

  return { calculateArcPosition, getCabinetGroup, isArcAssembly };
};
