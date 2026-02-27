/**
 * Students page backend: class roster, attendance records, student reports.
 * When Supabase is configured, these sync to the backend.
 */
import { supabase, hasSupabase } from '../lib/supabase';
import type { ClassRosterEntry } from '../contexts/ClassesContext';
import type { AttendanceRecord } from '../contexts/ClassesContext';

const ROSTER_REPORT_PREFIX = 'roster-';

export async function fetchClassRoster(): Promise<ClassRosterEntry[]> {
  if (!hasSupabase || !supabase) return [];
  const { data, error } = await supabase
    .from('class_roster')
    .select('class_id, student_email, student_name')
    .order('class_id');
  if (error) {
    console.warn('[fetchClassRoster]', error.message);
    return [];
  }
  return (data ?? []).map((r: any) => ({
    classId: r.class_id,
    studentEmail: r.student_email ?? '',
    studentName: r.student_name ?? r.student_email ?? '',
  }));
}

export async function fetchAttendanceRecords(): Promise<AttendanceRecord[]> {
  if (!hasSupabase || !supabase) return [];
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .order('timestamp', { ascending: false });
  if (error) {
    console.warn('[fetchAttendanceRecords]', error.message);
    return [];
  }
  return (data ?? []).map((r: any) => ({
    id: r.id,
    classId: r.class_id,
    className: r.class_name,
    studentId: r.student_id,
    studentName: r.student_name,
    studentEmail: r.student_email,
    department: r.department,
    year: r.year,
    section: r.section,
    timestamp: r.timestamp,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

export async function fetchStudentReports(): Promise<Record<string, string>> {
  if (!hasSupabase || !supabase) return {};
  const { data, error } = await supabase.from('student_reports').select('report_key, report_text');
  if (error) {
    console.warn('[fetchStudentReports]', error.message);
    return {};
  }
  const out: Record<string, string> = {};
  for (const row of data ?? []) {
    out[row.report_key] = row.report_text ?? '';
  }
  return out;
}

export async function addRosterEntryToBackend(
  classId: string,
  studentEmail: string,
  studentName: string
): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { error } = await supabase.from('class_roster').upsert(
    {
      class_id: classId,
      student_email: studentEmail.trim().toLowerCase(),
      student_name: (studentName || studentEmail).trim(),
    },
    { onConflict: 'class_id,student_email' }
  );
  if (error) {
    console.warn('[addRosterEntryToBackend]', error.message);
    return false;
  }
  return true;
}

export async function insertAttendanceToBackend(record: AttendanceRecord): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { error } = await supabase.from('attendance_records').upsert(
    {
      id: record.id,
      class_id: record.classId,
      class_name: record.className,
      student_id: record.studentId,
      student_name: record.studentName,
      student_email: record.studentEmail,
      department: record.department,
      year: record.year,
      section: record.section,
      timestamp: record.timestamp,
      latitude: record.latitude ?? null,
      longitude: record.longitude ?? null,
    },
    { onConflict: 'id' }
  );
  if (error) {
    console.warn('[insertAttendanceToBackend]', error.message);
    return false;
  }
  return true;
}

export async function setReportInBackend(reportKey: string, reportText: string): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { error } = await supabase
    .from('student_reports')
    .upsert({ report_key: reportKey, report_text: reportText ?? '', updated_at: new Date().toISOString() }, { onConflict: 'report_key' });
  if (error) {
    console.warn('[setReportInBackend]', error.message);
    return false;
  }
  return true;
}

export { ROSTER_REPORT_PREFIX };

/** Live location: student app sends when open; staff views in class detail */
export interface LiveLocation {
  student_email: string;
  latitude: number;
  longitude: number;
  updated_at: string;
}

const LIVE_LOCATION_MAX_AGE_MS = 10 * 60 * 1000; // 10 min = "live"

export function isLiveLocationFresh(updatedAt: string): boolean {
  const t = new Date(updatedAt).getTime();
  return Date.now() - t < LIVE_LOCATION_MAX_AGE_MS;
}

export async function upsertLiveLocation(
  studentEmail: string,
  latitude: number,
  longitude: number
): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const email = studentEmail.trim().toLowerCase();
  if (!email) return false;
  const { error } = await supabase.from('student_live_locations').upsert(
    { student_email: email, latitude, longitude, updated_at: new Date().toISOString() },
    { onConflict: 'student_email' }
  );
  if (error) {
    console.warn('[upsertLiveLocation]', error.message);
    return false;
  }
  return true;
}

export async function fetchLiveLocations(studentEmails?: string[]): Promise<Record<string, LiveLocation>> {
  if (!hasSupabase || !supabase) return {};
  let query = supabase.from('student_live_locations').select('student_email, latitude, longitude, updated_at');
  if (studentEmails && studentEmails.length > 0) {
    const normalized = studentEmails.map((e) => e.trim().toLowerCase());
    query = query.in('student_email', normalized);
  }
  const { data, error } = await query;
  if (error) {
    console.warn('[fetchLiveLocations]', error.message);
    return {};
  }
  const out: Record<string, LiveLocation> = {};
  for (const row of data ?? []) {
    out[(row as any).student_email] = {
      student_email: (row as any).student_email,
      latitude: (row as any).latitude,
      longitude: (row as any).longitude,
      updated_at: (row as any).updated_at,
    };
  }
  return out;
}
