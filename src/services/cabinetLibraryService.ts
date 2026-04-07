import { supabase } from '@/lib/supabase';
import type { CabinetDefinition } from '@/types/cabinet-library.types';

// Supabase 行格式 → CabinetDefinition
function rowToDefinition(row: Record<string, unknown>): CabinetDefinition {
  return {
    id: row.id as string,
    model: row.model as string,
    pixelPitch: row.pixel_pitch as CabinetDefinition['pixelPitch'],
    shape: row.shape as CabinetDefinition['shape'],
    width: row.width as number,
    height: row.height as number,
    power: row.power as number,
    weight: row.weight as number | undefined,
    resolution: {
      width: row.resolution_width as number,
      height: row.resolution_height as number,
    },
    assemblyTypes: row.assembly_types as CabinetDefinition['assemblyTypes'],
    connectorType: row.connector_type as CabinetDefinition['connectorType'],
    color: row.color as string | undefined,
    description: row.description as string | undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

// CabinetDefinition → Supabase 行格式
function definitionToRow(def: CabinetDefinition) {
  return {
    id: def.id,
    model: def.model,
    pixel_pitch: def.pixelPitch,
    shape: def.shape,
    width: def.width,
    height: def.height,
    power: def.power,
    weight: def.weight ?? null,
    resolution_width: def.resolution.width,
    resolution_height: def.resolution.height,
    assembly_types: def.assemblyTypes,
    connector_type: def.connectorType,
    color: def.color ?? null,
    description: def.description ?? null,
    updated_at: new Date().toISOString(),
  };
}

// 读取全部箱体定义
export async function fetchAllDefinitions(): Promise<CabinetDefinition[]> {
  const { data, error } = await supabase
    .from('cabinet_definitions')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data as Record<string, unknown>[]).map(rowToDefinition);
}

// 新增或更新一条定义（管理员）
export async function upsertDefinition(def: CabinetDefinition): Promise<void> {
  const { error } = await supabase
    .from('cabinet_definitions')
    .upsert(definitionToRow(def));

  if (error) throw error;
}

// 删除一条定义（管理员）
export async function removeDefinition(id: string): Promise<void> {
  const { error } = await supabase
    .from('cabinet_definitions')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// 管理员邮箱登录
export async function signInAdmin(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

// 管理员退出
export async function signOutAdmin(): Promise<void> {
  await supabase.auth.signOut();
}
