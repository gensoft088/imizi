import { supabase } from '@/db/supabase';
import type {
  Family, FamilyPerson, FamilyBranch, Marriage,
  GalleryPhoto, ImportantDate, Invitation, ActivityLog,
  ParentChildRelation, FamilyMemberAuth
} from '@/types/types';

// ── Families ──────────────────────────────────────────────
/**
 * Atomically creates a family and joins the caller as admin
 * using a SECURITY DEFINER RPC to avoid the RLS circular-dependency
 * that occurs when INSERT + SELECT membership check happen separately.
 */
export async function createFamily(data: {
  name: string; description?: string; photo_url?: string;
  location?: string; founder_name?: string; created_by: string;
}): Promise<Family | null> {
  const { data: family, error } = await supabase.rpc('create_family_and_join', {
    p_name: data.name,
    p_description: data.description ?? null,
    p_photo_url: data.photo_url ?? null,
    p_location: data.location ?? null,
    p_founder_name: data.founder_name ?? null,
  });
  if (error) { console.error('createFamily error:', error); return null; }
  return family as Family;
}

export async function joinFamily(family_id: string, user_id: string, role: 'admin' | 'member' = 'member') {
  const { error } = await supabase
    .from('family_members_auth').insert({ family_id, user_id, role });
  if (error) { console.error('joinFamily error:', error); return false; }
  return true;
}

export async function getFamily(family_id: string): Promise<Family | null> {
  const { data, error } = await supabase
    .from('families').select('*').eq('id', family_id).maybeSingle();
  if (error) { console.error('getFamily error:', error); return null; }
  return data;
}

export async function updateFamily(family_id: string, data: Partial<Family>): Promise<boolean> {
  const { error } = await supabase.from('families').update(data).eq('id', family_id);
  if (error) { console.error('updateFamily error:', error); return false; }
  return true;
}

export async function getFamilyMembers(family_id: string): Promise<FamilyMemberAuth[]> {
  const { data, error } = await supabase
    .from('family_members_auth')
    .select('*, profiles(*)')
    .eq('family_id', family_id)
    .order('joined_at', { ascending: true });
  if (error) { console.error('getFamilyMembers error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

export async function getFamilyStats(family_id: string) {
  const [personsRes, relationsRes, marriagesRes, photosRes, branchesRes] = await Promise.all([
    supabase.from('family_persons').select('id, generation', { count: 'exact' }).eq('family_id', family_id),
    supabase.from('parent_child_relations').select('id', { count: 'exact' }).eq('family_id', family_id),
    supabase.from('marriages').select('id', { count: 'exact' }).eq('family_id', family_id),
    supabase.from('gallery_photos').select('id', { count: 'exact' }).eq('family_id', family_id),
    supabase.from('family_branches').select('id', { count: 'exact' }).eq('family_id', family_id),
  ]);
  const persons = personsRes.data ?? [];
  const generations = new Set(persons.map((p: any) => p.generation).filter(Boolean)).size;
  return {
    total_members: personsRes.count ?? 0,
    generations,
    children: relationsRes.count ?? 0,
    marriages: marriagesRes.count ?? 0,
    photos: photosRes.count ?? 0,
    branches: branchesRes.count ?? 0,
  };
}

// ── Family Persons ────────────────────────────────────────
export async function getPersons(family_id: string, opts?: {
  search?: string; branch_id?: string; generation?: number; gender?: string;
}): Promise<FamilyPerson[]> {
  let q = supabase
    .from('family_persons')
    .select('*, family_branches(id,name)')
    .eq('family_id', family_id)
    .order('last_name', { ascending: true })
    .order('first_name', { ascending: true })
    .limit(500);
  if (opts?.search) q = q.ilike('first_name', `%${opts.search}%`);
  if (opts?.branch_id) q = q.eq('branch_id', opts.branch_id);
  if (opts?.generation) q = q.eq('generation', opts.generation);
  if (opts?.gender) q = q.eq('gender', opts.gender);
  const { data, error } = await q;
  if (error) { console.error('getPersons error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

export async function getPerson(id: string): Promise<FamilyPerson | null> {
  const { data, error } = await supabase
    .from('family_persons')
    .select('*, family_branches(id,name)')
    .eq('id', id).maybeSingle();
  if (error) { console.error('getPerson error:', error); return null; }
  return data;
}

export async function createPerson(data: Partial<FamilyPerson> & { family_id: string; first_name: string; created_by: string }): Promise<FamilyPerson | null> {
  const { data: person, error } = await supabase
    .from('family_persons').insert(data).select().maybeSingle();
  if (error) { console.error('createPerson error:', error); return null; }
  return person;
}

export async function updatePerson(id: string, data: Partial<FamilyPerson>): Promise<boolean> {
  const { error } = await supabase.from('family_persons').update(data).eq('id', id);
  if (error) { console.error('updatePerson error:', error); return false; }
  return true;
}

export async function deletePerson(id: string): Promise<boolean> {
  const { error } = await supabase.from('family_persons').delete().eq('id', id);
  if (error) { console.error('deletePerson error:', error); return false; }
  return true;
}

export async function getPersonRelations(person_id: string, family_id: string) {
  const [parentsRes, childrenRes, marriageRes] = await Promise.all([
    supabase.from('parent_child_relations')
      .select('parent_id, family_persons!parent_child_relations_parent_id_fkey(*)')
      .eq('child_id', person_id).eq('family_id', family_id),
    supabase.from('parent_child_relations')
      .select('child_id, family_persons!parent_child_relations_child_id_fkey(*)')
      .eq('parent_id', person_id).eq('family_id', family_id),
    supabase.from('marriages')
      .select('*, person_a:family_persons!marriages_person_a_id_fkey(*), person_b:family_persons!marriages_person_b_id_fkey(*)')
      .eq('family_id', family_id)
      .or(`person_a_id.eq.${person_id},person_b_id.eq.${person_id}`),
  ]);
  const parents = (parentsRes.data ?? []).map((r: any) => r.family_persons).filter(Boolean) as FamilyPerson[];
  const children = (childrenRes.data ?? []).map((r: any) => r.family_persons).filter(Boolean) as FamilyPerson[];
  const spouses: FamilyPerson[] = [];
  for (const m of (marriageRes.data ?? []) as any[]) {
    if (m.person_a_id === person_id) spouses.push(m.person_b);
    else spouses.push(m.person_a);
  }
  // Siblings: share a parent
  let siblings: FamilyPerson[] = [];
  if (parents.length > 0) {
    const parentIds = parents.map(p => p.id);
    const { data: sibRel } = await supabase
      .from('parent_child_relations')
      .select('child_id, family_persons!parent_child_relations_child_id_fkey(*)')
      .in('parent_id', parentIds).eq('family_id', family_id)
      .neq('child_id', person_id);
    const sibMap = new Map<string, FamilyPerson>();
    for (const r of (sibRel ?? []) as any[]) {
      if (r.family_persons) sibMap.set(r.child_id, r.family_persons);
    }
    siblings = Array.from(sibMap.values());
  }
  return { parents, children, spouses, siblings };
}

// ── Parent-Child Relations ────────────────────────────────
export async function addParentChildRelation(family_id: string, parent_id: string, child_id: string): Promise<boolean> {
  const { error } = await supabase.from('parent_child_relations').insert({ family_id, parent_id, child_id });
  if (error && !error.message.includes('duplicate')) { console.error('addParentChildRelation error:', error); return false; }
  return true;
}

export async function deleteParentChildRelation(parent_id: string, child_id: string): Promise<boolean> {
  const { error } = await supabase.from('parent_child_relations').delete().eq('parent_id', parent_id).eq('child_id', child_id);
  if (error) { console.error('deleteParentChildRelation error:', error); return false; }
  return true;
}

export async function getAllRelations(family_id: string): Promise<ParentChildRelation[]> {
  const { data, error } = await supabase.from('parent_child_relations').select('*').eq('family_id', family_id).limit(2000);
  if (error) { console.error('getAllRelations error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

// ── Marriages ─────────────────────────────────────────────
export async function getMarriages(family_id: string): Promise<Marriage[]> {
  const { data, error } = await supabase
    .from('marriages')
    .select('*, person_a:family_persons!marriages_person_a_id_fkey(*), person_b:family_persons!marriages_person_b_id_fkey(*)')
    .eq('family_id', family_id)
    .order('marriage_date', { ascending: false })
    .limit(200);
  if (error) { console.error('getMarriages error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

export async function createMarriage(data: { family_id: string; person_a_id: string; person_b_id: string; marriage_date?: string | null; marriage_place?: string | null; photo_url?: string | null; notes?: string | null }): Promise<Marriage | null> {
  const { data: marriage, error } = await supabase.from('marriages').insert(data).select().maybeSingle();
  if (error) { console.error('createMarriage error:', error); return null; }
  return marriage;
}

export async function deleteMarriage(id: string): Promise<boolean> {
  const { error } = await supabase.from('marriages').delete().eq('id', id);
  if (error) { console.error('deleteMarriage error:', error); return false; }
  return true;
}

// ── Branches ──────────────────────────────────────────────
export async function getBranches(family_id: string): Promise<FamilyBranch[]> {
  const { data, error } = await supabase
    .from('family_branches').select('*').eq('family_id', family_id)
    .order('name', { ascending: true }).limit(100);
  if (error) { console.error('getBranches error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

export async function createBranch(family_id: string, name: string, description?: string): Promise<FamilyBranch | null> {
  const { data, error } = await supabase.from('family_branches').insert({ family_id, name, description: description || null }).select().maybeSingle();
  if (error) { console.error('createBranch error:', error); return null; }
  return data;
}

export async function deleteBranch(id: string): Promise<boolean> {
  const { error } = await supabase.from('family_branches').delete().eq('id', id);
  if (error) { console.error('deleteBranch error:', error); return false; }
  return true;
}

// ── Gallery ───────────────────────────────────────────────
export async function getGalleryPhotos(family_id: string): Promise<GalleryPhoto[]> {
  const { data, error } = await supabase
    .from('gallery_photos')
    .select('*, photo_tags(person_id, family_persons(id,first_name,last_name,photo_url))')
    .eq('family_id', family_id)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) { console.error('getGalleryPhotos error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

export async function createGalleryPhoto(data: {
  family_id: string; photo_url: string; title?: string; description?: string;
  photo_date?: string; category?: string; uploaded_by: string;
}, taggedPersonIds?: string[]): Promise<GalleryPhoto | null> {
  const { data: photo, error } = await supabase.from('gallery_photos').insert(data).select().maybeSingle();
  if (error) { console.error('createGalleryPhoto error:', error); return null; }
  if (photo && taggedPersonIds && taggedPersonIds.length > 0) {
    await supabase.from('photo_tags').insert(taggedPersonIds.map(pid => ({ photo_id: photo.id, person_id: pid })));
  }
  return photo;
}

export async function deleteGalleryPhoto(id: string): Promise<boolean> {
  const { error } = await supabase.from('gallery_photos').delete().eq('id', id);
  if (error) { console.error('deleteGalleryPhoto error:', error); return false; }
  return true;
}

// ── Important Dates ───────────────────────────────────────
export async function getImportantDates(family_id: string): Promise<ImportantDate[]> {
  const { data, error } = await supabase
    .from('important_dates')
    .select('*, family_persons(id,first_name,last_name,photo_url)')
    .eq('family_id', family_id)
    .order('date_value', { ascending: true })
    .limit(200);
  if (error) { console.error('getImportantDates error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

export async function createImportantDate(data: {
  family_id: string; title: string; date_value: string; date_type: string;
  description?: string; related_person_id?: string; is_recurring?: boolean; created_by: string;
}): Promise<ImportantDate | null> {
  const { data: d, error } = await supabase.from('important_dates').insert(data).select().maybeSingle();
  if (error) { console.error('createImportantDate error:', error); return null; }
  return d;
}

export async function deleteImportantDate(id: string): Promise<boolean> {
  const { error } = await supabase.from('important_dates').delete().eq('id', id);
  if (error) { console.error('deleteImportantDate error:', error); return false; }
  return true;
}

export async function getUpcomingDates(family_id: string, days = 30): Promise<ImportantDate[]> {
  const all = await getImportantDates(family_id);
  const today = new Date();
  const upcoming: (ImportantDate & { next_date: Date })[] = [];
  for (const d of all) {
    const base = new Date(d.date_value);
    if (d.is_recurring) {
      const thisYear = new Date(today.getFullYear(), base.getMonth(), base.getDate());
      const nextYear = new Date(today.getFullYear() + 1, base.getMonth(), base.getDate());
      const candidate = thisYear >= today ? thisYear : nextYear;
      const diff = (candidate.getTime() - today.getTime()) / 86400000;
      if (diff <= days) upcoming.push({ ...d, next_date: candidate });
    } else {
      const diff = (base.getTime() - today.getTime()) / 86400000;
      if (diff >= 0 && diff <= days) upcoming.push({ ...d, next_date: base });
    }
  }
  return upcoming.sort((a, b) => a.next_date.getTime() - b.next_date.getTime()) as ImportantDate[];
}

// ── Activity Log ──────────────────────────────────────────
export async function logActivity(family_id: string, user_id: string, action: string, description: string, entity_type?: string, entity_id?: string) {
  await supabase.from('activity_log').insert({ family_id, user_id, action, description, entity_type, entity_id: entity_id || null });
}

export async function getActivityLog(family_id: string, limit = 20): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from('activity_log').select('*').eq('family_id', family_id)
    .order('created_at', { ascending: false }).limit(limit);
  if (error) { console.error('getActivityLog error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

// ── Invitations ───────────────────────────────────────────
export async function createInvitation(family_id: string, invited_by: string, email: string): Promise<Invitation | null> {
  const { data, error } = await supabase.from('invitations')
    .insert({ family_id, invited_by, email }).select().maybeSingle();
  if (error) { console.error('createInvitation error:', error); return null; }
  return data;
}

export async function getInvitationByToken(token: string): Promise<Invitation | null> {
  const { data, error } = await supabase.from('invitations')
    .select('*, families(*)').eq('token', token).maybeSingle();
  if (error) { console.error('getInvitationByToken error:', error); return null; }
  return data;
}

export async function acceptInvitation(invitation_id: string, family_id: string, user_id: string): Promise<boolean> {
  const ok = await joinFamily(family_id, user_id, 'member');
  if (ok) {
    await supabase.from('invitations').update({ status: 'accepted' }).eq('id', invitation_id);
  }
  return ok;
}

export async function getInvitations(family_id: string): Promise<Invitation[]> {
  const { data, error } = await supabase
    .from('invitations').select('*').eq('family_id', family_id)
    .order('created_at', { ascending: false }).limit(100);
  if (error) { console.error('getInvitations error:', error); return []; }
  return Array.isArray(data) ? data : [];
}

// ── Profiles ──────────────────────────────────────────────
export async function updateProfile(user_id: string, data: { full_name?: string; avatar_url?: string }): Promise<boolean> {
  const { error } = await supabase.from('profiles').update(data).eq('id', user_id);
  if (error) { console.error('updateProfile error:', error); return false; }
  return true;
}

// ── Family Member Auth management ─────────────────────────
export async function updateFamilyMemberRole(family_id: string, user_id: string, role: 'admin' | 'member'): Promise<boolean> {
  const { error } = await supabase
    .from('family_members_auth').update({ role })
    .eq('family_id', family_id).eq('user_id', user_id);
  if (error) { console.error('updateFamilyMemberRole error:', error); return false; }
  return true;
}

export async function removeFamilyMember(family_id: string, user_id: string): Promise<boolean> {
  const { error } = await supabase
    .from('family_members_auth').delete()
    .eq('family_id', family_id).eq('user_id', user_id);
  if (error) { console.error('removeFamilyMember error:', error); return false; }
  return true;
}

// ── Storage Upload Helper ─────────────────────────────────
export async function uploadImage(bucket: string, path: string, file: File): Promise<string | null> {
  // Compress if > 1MB
  let uploadFile = file;
  if (file.size > 1024 * 1024) {
    uploadFile = await compressImage(file);
  }
  const safeName = path.replace(/[^a-zA-Z0-9/_.-]/g, '_');
  const { data, error } = await supabase.storage.from(bucket).upload(safeName, uploadFile, {
    contentType: uploadFile.type, upsert: true,
  });
  if (error) { console.error('uploadImage error:', error); return null; }
  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return urlData.publicUrl;
}

async function compressImage(file: File, quality = 0.8): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      const MAX = 1920;
      let { width, height } = img;
      if (width > MAX || height > MAX) {
        if (width > height) { height = Math.round(height * MAX / width); width = MAX; }
        else { width = Math.round(width * MAX / height); height = MAX; }
      }
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (blob) resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' }));
        else resolve(file);
      }, 'image/webp', quality);
    };
    img.src = url;
  });
}
