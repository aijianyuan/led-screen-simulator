import { supabase } from '@/lib/supabase';
import type { SerializableProject } from '@/utils/saveUtils';

export interface Template {
  id: string;
  name: string;
  description?: string;
  thumbnailUrl?: string;
  projectData: SerializableProject;
  cabinetCount: number;
  createdAt: string;
  updatedAt: string;
}

function rowToTemplate(row: Record<string, unknown>): Template {
  return {
    id: row.id as string,
    name: row.name as string,
    description: row.description as string | undefined,
    thumbnailUrl: row.thumbnail_url as string | undefined,
    projectData: row.project_data as SerializableProject,
    cabinetCount: row.cabinet_count as number,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export async function fetchAllTemplates(): Promise<Template[]> {
  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as Record<string, unknown>[]).map(rowToTemplate);
}

export async function upsertTemplate(
  t: Omit<Template, 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<Template> {
  const row = {
    ...(t.id ? { id: t.id } : {}),
    name: t.name,
    description: t.description ?? null,
    thumbnail_url: t.thumbnailUrl ?? null,
    project_data: t.projectData,
    cabinet_count: t.cabinetCount,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('templates')
    .upsert(row)
    .select()
    .single();

  if (error) throw error;
  return rowToTemplate(data as Record<string, unknown>);
}

export async function removeTemplate(id: string): Promise<void> {
  const { error } = await supabase.from('templates').delete().eq('id', id);
  if (error) throw error;

  // Also delete thumbnail from storage (best effort)
  await supabase.storage.from('template-thumbnails').remove([`${id}.png`]);
}

export async function uploadThumbnail(id: string, blob: Blob): Promise<string> {
  const { error } = await supabase.storage
    .from('template-thumbnails')
    .upload(`${id}.png`, blob, { upsert: true, contentType: 'image/png' });

  if (error) throw error;

  const { data } = supabase.storage
    .from('template-thumbnails')
    .getPublicUrl(`${id}.png`);

  return data.publicUrl;
}
