import { useState, useEffect, useCallback } from 'react';
import type { Profile } from '../types/auth';
import { fetchAllStudents } from '../services/studentsApi';
import { useClasses } from '../contexts/ClassesContext';

/** Minimal student-like shape when built from roster/attendance (no Supabase) */
export interface StudentEntry {
  id: string;
  email: string;
  full_name: string | null;
  student_id?: string;
  department?: string;
  year?: string;
  section?: string;
}

function uniqueStudentsFromClasses(
  roster: { studentEmail: string; studentName: string }[],
  attendance: { studentEmail: string; studentName: string; department?: string; year?: string; section?: string }[]
): StudentEntry[] {
  const byEmail = new Map<string, StudentEntry>();
  for (const r of roster) {
    const e = r.studentEmail?.trim().toLowerCase();
    if (e && !byEmail.has(e)) byEmail.set(e, { id: e, email: e, full_name: r.studentName || e });
  }
  for (const a of attendance) {
    const e = a.studentEmail?.trim().toLowerCase();
    if (!e) continue;
    if (!byEmail.has(e)) {
      byEmail.set(e, {
        id: e,
        email: e,
        full_name: a.studentName || e,
        department: a.department,
        year: a.year,
        section: a.section,
      });
    }
  }
  return Array.from(byEmail.values()).sort((a, b) => (a.full_name || a.email).localeCompare(b.full_name || b.email));
}

export function useAllStudents(): {
  students: (Profile | StudentEntry)[];
  loading: boolean;
  refresh: () => Promise<void>;
  fromSupabase: boolean;
} {
  const { classes, getRosterForClass, attendanceRecords } = useClasses();
  const [list, setList] = useState<(Profile | StudentEntry)[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromSupabase, setFromSupabase] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const fromApi = await fetchAllStudents();
    if (fromApi.length > 0) {
      setList(fromApi);
      setFromSupabase(true);
    } else {
      const roster = classes.flatMap((c) => getRosterForClass(c.id));
      const fallback = uniqueStudentsFromClasses(roster, attendanceRecords);
      setList(fallback);
      setFromSupabase(false);
    }
    setLoading(false);
  }, [classes, getRosterForClass, attendanceRecords]);

  useEffect(() => {
    load();
  }, [load]);

  return { students: list, loading, refresh: load, fromSupabase };
}
