import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { GeoPoint } from '../utils/geofence';

export interface AttendanceSession {
  classId: string;
  className: string;
  classroomId: string;
  staffIp: string;
  staffLocation: GeoPoint | null;
  startedAt: string;
}

interface AttendanceSessionContextType {
  session: AttendanceSession | null;
  startSession: (classId: string, className: string, classroomId: string, staffIp: string, staffLocation: GeoPoint | null) => void;
  endSession: () => void;
}

const AttendanceSessionContext = createContext<AttendanceSessionContextType | undefined>(undefined);

export function AttendanceSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AttendanceSession | null>(null);

  const startSession = useCallback(
    (classId: string, className: string, classroomId: string, staffIp: string, staffLocation: GeoPoint | null) => {
      setSession({
        classId,
        className,
        classroomId,
        staffIp,
        staffLocation,
        startedAt: new Date().toISOString(),
      });
    },
    []
  );

  const endSession = useCallback(() => {
    setSession(null);
  }, []);

  return (
    <AttendanceSessionContext.Provider value={{ session, startSession, endSession }}>
      {children}
    </AttendanceSessionContext.Provider>
  );
}

export function useAttendanceSession() {
  const ctx = useContext(AttendanceSessionContext);
  if (!ctx) {
    throw new Error('useAttendanceSession must be used within AttendanceSessionProvider');
  }
  return ctx;
}
