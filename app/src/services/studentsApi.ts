/**
 * Fetch all student profiles for staff view.
 * Uses Supabase when available; otherwise returns [] (caller can use local fallback).
 */
import type { Profile } from '../types/auth';
import { supabase, hasSupabase } from '../lib/supabase';

function rowToProfile(row: any): Profile {
  const rawName = row.full_name;
  const rawEmail = row.email ?? '';
  return {
    id: row.id,
    email: rawEmail,
    full_name: (rawName != null && String(rawName).trim() !== '') ? String(rawName).trim() : null,
    role: (row.role ?? 'student') as 'student',
    avatar_url: row.avatar_url ?? null,
    created_at: row.created_at ?? new Date().toISOString(),
    updated_at: row.updated_at ?? new Date().toISOString(),
    student_id: row.student_id ?? undefined,
    staff_id: row.staff_id ?? undefined,
    admin_id: row.admin_id ?? undefined,
    phone: row.phone ?? undefined,
    department: row.department ?? undefined,
    course: row.course ?? undefined,
    designation: row.designation ?? undefined,
    year: row.year ?? undefined,
    section: row.section ?? undefined,
    face_encoding: Array.isArray(row.face_encoding) ? row.face_encoding : undefined,
  };
}

export async function fetchAllStudents(): Promise<Profile[]> {
  if (!hasSupabase || !supabase) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, student_id, department, course, year, section, phone, created_at, updated_at, face_encoding')
    .eq('role', 'student')
    .order('full_name', { ascending: true, nullsFirst: false });
  if (error) {
    console.warn('[fetchAllStudents]', error.message);
    return [];
  }
  return (data ?? []).map(rowToProfile);
}
