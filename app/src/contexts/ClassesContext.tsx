import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { hasSupabase } from '../lib/supabase';
import {
  fetchClassRoster,
  fetchAttendanceRecords,
  fetchStudentReports,
  addRosterEntryToBackend,
  insertAttendanceToBackend,
  setReportInBackend,
} from '../services/studentsBackend';

const STORAGE_KEY = '@campuscur_classes_data';

export interface Classroom {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  geofenceRadiusMeters: number;
  networkIp: string;
  createdAt: string;
}

export interface Class {
  id: string;
  name: string;
  code: string;
  department: string;
  year: string;
  section: string;
  time: string;
  classroomId: string;
  createdAt: string;
  createdBy: string;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  className: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  department: string;
  year: string;
  section: string;
  timestamp: string;
  /** Live location when student marked attendance (for staff to open in map) */
  latitude?: number;
  longitude?: number;
}

export interface GroupedStudents {
  key: string;
  label: string;
  students: AttendanceRecord[];
}

/** Enrolled student in a class (tutor-visible roster) */
export interface ClassRosterEntry {
  classId: string;
  studentEmail: string;
  studentName: string;
}

interface ClassesContextType {
  classrooms: Classroom[];
  classes: Class[];
  attendanceRecords: AttendanceRecord[];
  addClassroom: (c: Omit<Classroom, 'id' | 'createdAt'>) => void;
  addClass: (c: Omit<Class, 'id' | 'createdAt' | 'createdBy'>) => void;
  recordAttendance: (r: Omit<AttendanceRecord, 'id'>) => void;
  getClassroom: (id: string) => Classroom | undefined;
  getClass: (id: string) => Class | undefined;
  getAttendanceForClass: (classId: string) => AttendanceRecord[];
  getRosterForClass: (classId: string) => ClassRosterEntry[];
  addStudentToClass: (classId: string, studentEmail: string, studentName: string) => void;
  removeStudentFromClass: (classId: string, studentEmail: string) => void;
  getStudentsGroupedByDeptYearSection: (classId?: string) => GroupedStudents[];
  getStudentReport: (recordId: string) => string;
  getStudentReportForRoster: (classId: string, studentEmail: string) => string;
  setStudentReport: (recordId: string, text: string) => void;
  setStudentReportForRoster: (classId: string, studentEmail: string, text: string) => void;
  refreshFromBackend: () => Promise<void>;
}

const ClassesContext = createContext<ClassesContextType | undefined>(undefined);

const ROSTER_REPORT_PREFIX = 'roster-';

export function ClassesProvider({ children }: { children: ReactNode }) {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [classRoster, setClassRoster] = useState<ClassRosterEntry[]>([]);
  const [studentReports, setStudentReportsState] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        setClassrooms(data.classrooms || []);
        setClasses(data.classes || []);
        setAttendanceRecords(data.attendanceRecords || []);
        setClassRoster(data.classRoster || []);
        setStudentReportsState(data.studentReports || {});
      }
      if (hasSupabase) {
        const [roster, attendance, reports] = await Promise.all([
          fetchClassRoster(),
          fetchAttendanceRecords(),
          fetchStudentReports(),
        ]);
        setClassRoster(roster);
        setAttendanceRecords(attendance);
        setStudentReportsState(reports);
      }
    } catch {
      setClassrooms([]);
      setClasses([]);
      setAttendanceRecords([]);
      setClassRoster([]);
      setStudentReportsState({});
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refreshFromBackend = useCallback(async () => {
    if (!hasSupabase) return;
    try {
      const [roster, attendance, reports] = await Promise.all([
        fetchClassRoster(),
        fetchAttendanceRecords(),
        fetchStudentReports(),
      ]);
      setClassRoster(roster);
      setAttendanceRecords(attendance);
      setStudentReportsState(reports);
    } catch {}
  }, []);

  const persist = useCallback(
    async (
      cr: Classroom[],
      c: Class[],
      a: AttendanceRecord[],
      roster?: ClassRosterEntry[],
      reports?: Record<string, string>
    ) => {
      try {
        const payload = {
          classrooms: cr,
          classes: c,
          attendanceRecords: a,
          classRoster: roster ?? classRoster,
          studentReports: reports ?? studentReports,
        };
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {}
    },
    [classRoster, studentReports]
  );

  const addClassroom = useCallback(
    (input: Omit<Classroom, 'id' | 'createdAt'>) => {
      const newRoom: Classroom = {
        ...input,
        id: `room-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setClassrooms((prev) => {
        const next = [...prev, newRoom];
        persist(next, classes, attendanceRecords, classRoster, studentReports);
        return next;
      });
    },
    [classes, attendanceRecords, classRoster, studentReports, persist]
  );

  const getClassroom = useCallback(
    (id: string) => classrooms.find((r) => r.id === id),
    [classrooms]
  );

  const getClass = useCallback(
    (id: string) => classes.find((c) => c.id === id),
    [classes]
  );

  const addClass = useCallback(
    (input: Omit<Class, 'id' | 'createdAt' | 'createdBy'>) => {
      const newClass: Class = {
        ...input,
        id: `class-${Date.now()}`,
        createdAt: new Date().toISOString(),
        createdBy: 'staff',
      };
      setClasses((prev) => {
        const next = [...prev, newClass];
        persist(classrooms, next, attendanceRecords, classRoster, studentReports);
        return next;
      });
    },
    [classrooms, attendanceRecords, classRoster, studentReports, persist]
  );

  const recordAttendance = useCallback(
    (input: Omit<AttendanceRecord, 'id'>) => {
      const record: AttendanceRecord = {
        ...input,
        id: `att-${Date.now()}`,
      };
      const newRecords = [...attendanceRecords, record];
      setAttendanceRecords(newRecords);
      insertAttendanceToBackend(record);
      const email = (input.studentEmail || '').trim().toLowerCase();
      if (email && !classRoster.some((e) => e.classId === input.classId && e.studentEmail === email)) {
        const newRoster = [
          ...classRoster,
          { classId: input.classId, studentEmail: email, studentName: input.studentName || email },
        ];
        setClassRoster(newRoster);
        persist(classrooms, classes, newRecords, newRoster, studentReports);
        addRosterEntryToBackend(input.classId, email, input.studentName || email);
      } else {
        persist(classrooms, classes, newRecords, classRoster, studentReports);
      }
    },
    [classrooms, classes, attendanceRecords, classRoster, studentReports, persist]
  );

  const getAttendanceForClass = useCallback(
    (classId: string) => {
      return attendanceRecords.filter((r) => r.classId === classId);
    },
    [attendanceRecords]
  );

  const getRosterForClass = useCallback(
    (classId: string) => {
      return classRoster.filter((r) => r.classId === classId);
    },
    [classRoster]
  );

  const addStudentToClass = useCallback(
    (classId: string, studentEmail: string, studentName: string) => {
      const normalizedEmail = studentEmail.trim().toLowerCase();
      if (!normalizedEmail) return;
      const name = studentName.trim() || normalizedEmail;
      setClassRoster((prev) => {
        if (prev.some((e) => e.classId === classId && e.studentEmail === normalizedEmail)) return prev;
        const next = [...prev, { classId, studentEmail: normalizedEmail, studentName: name }];
        persist(classrooms, classes, attendanceRecords, next, studentReports);
        addRosterEntryToBackend(classId, normalizedEmail, name);
        return next;
      });
    },
    [classrooms, classes, attendanceRecords, studentReports, persist]
  );

  const removeStudentFromClass = useCallback(
    (classId: string, studentEmail: string) => {
      const normalizedEmail = studentEmail.trim().toLowerCase();
      setClassRoster((prev) => {
        const next = prev.filter((e) => !(e.classId === classId && e.studentEmail === normalizedEmail));
        persist(classrooms, classes, attendanceRecords, next, studentReports);
        return next;
      });
    },
    [classrooms, classes, attendanceRecords, studentReports, persist]
  );

  const getStudentsGroupedByDeptYearSection = useCallback(
    (classId?: string) => {
      let records = attendanceRecords;
      if (classId) {
        records = records.filter((r) => r.classId === classId);
      }
      const map = new Map<string, AttendanceRecord[]>();
      for (const r of records) {
        const key = `${r.department}|${r.year}|${r.section}`;
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(r);
      }
      return Array.from(map.entries()).map(([key, students]) => ({
        key,
        label: students[0]
          ? `${students[0].department} · Year ${students[0].year} · Section ${students[0].section}`
          : key,
        students: students.sort((a, b) => a.studentName.localeCompare(b.studentName)),
      }));
    },
    [attendanceRecords]
  );

  const getStudentReport = useCallback(
    (recordId: string) => studentReports[recordId] ?? '',
    [studentReports]
  );

  const getStudentReportForRoster = useCallback(
    (classId: string, studentEmail: string) =>
      studentReports[`${ROSTER_REPORT_PREFIX}${classId}-${studentEmail.trim().toLowerCase()}`] ?? '',
    [studentReports]
  );

  const setStudentReportForRoster = useCallback(
    (classId: string, studentEmail: string, text: string) => {
      const key = `${ROSTER_REPORT_PREFIX}${classId}-${studentEmail.trim().toLowerCase()}`;
      setStudentReportsState((prev) => {
        const next = { ...prev, [key]: text };
        persist(classrooms, classes, attendanceRecords, classRoster, next);
        setReportInBackend(key, text);
        return next;
      });
    },
    [classrooms, classes, attendanceRecords, classRoster, persist]
  );

  const setStudentReport = useCallback(
    (recordId: string, text: string) => {
      setStudentReportsState((prev) => {
        const next = { ...prev, [recordId]: text };
        persist(classrooms, classes, attendanceRecords, classRoster, next);
        setReportInBackend(recordId, text);
        return next;
      });
    },
    [classrooms, classes, attendanceRecords, classRoster, persist]
  );

  return (
    <ClassesContext.Provider
      value={{
        classrooms,
        classes,
        attendanceRecords,
        addClassroom,
        addClass,
        getClassroom,
        getClass,
        recordAttendance,
        getAttendanceForClass,
        getRosterForClass,
        addStudentToClass,
        removeStudentFromClass,
        getStudentsGroupedByDeptYearSection,
        getStudentReport,
        getStudentReportForRoster,
        setStudentReport,
        setStudentReportForRoster,
        refreshFromBackend,
      }}
    >
      {children}
    </ClassesContext.Provider>
  );
}

export function useClasses() {
  const ctx = useContext(ClassesContext);
  if (!ctx) {
    throw new Error('useClasses must be used within ClassesProvider');
  }
  return ctx;
}
