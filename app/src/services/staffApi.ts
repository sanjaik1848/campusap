/**
 * Fetch all staff profiles. Only students and admins can see staff office location; staff cannot see other staff locations.
 */
import type { Profile } from '../types/auth';
import { supabase, hasSupabase } from '../lib/supabase';

function rowToProfile(row: any, includeLocation: boolean): Profile {
  const p: Profile = {
    id: row.id,
    email: row.email ?? '',
    full_name: row.full_name ?? null,
    role: 'staff',
    avatar_url: row.avatar_url ?? null,
    created_at: row.created_at ?? new Date().toISOString(),
    updated_at: row.updated_at ?? new Date().toISOString(),
    staff_id: row.staff_id ?? undefined,
    phone: row.phone ?? undefined,
    department: row.department ?? undefined,
    designation: row.designation ?? undefined,
  };
  if (includeLocation) {
    p.office_latitude = row.office_latitude ?? undefined;
    p.office_longitude = row.office_longitude ?? undefined;
  }
  return p;
}

/** viewerRole: only 'student' and 'admin' can see staff office location; 'staff' cannot. */
export async function fetchAllStaff(viewerRole?: 'student' | 'staff' | 'admin'): Promise<Profile[]> {
  if (!hasSupabase || !supabase) return [];
  const includeLocation = viewerRole === 'student' || viewerRole === 'admin';
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, staff_id, department, designation, phone, office_latitude, office_longitude, created_at, updated_at')
    .eq('role', 'staff')
    .order('full_name', { ascending: true, nullsFirst: false });
  if (error) {
    console.warn('[fetchAllStaff]', error.message);
    return [];
  }
  return (data ?? []).map((row) => rowToProfile(row, includeLocation));
}
