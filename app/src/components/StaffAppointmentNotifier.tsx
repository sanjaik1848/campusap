/**
 * Subscribes to Supabase Realtime for new appointment_requests for the current staff.
 * Shows an in-app alert and notifies listeners (e.g. Alerts screen) so the list can refresh.
 */
import React, { useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase, hasSupabase } from '../lib/supabase';
import { notifyNewAppointmentRequest } from '../services/appointmentNotifications';

export default function StaffAppointmentNotifier() {
  const { user, profile } = useAuth();
  const subscribed = useRef(false);

  useEffect(() => {
    if (!hasSupabase || !supabase || profile?.role !== 'staff' && profile?.role !== 'admin') return;
    const email = user?.email?.trim().toLowerCase();
    if (!email) return;

    const channel = supabase
      .channel('appointment-requests-staff')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'appointment_requests',
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const rowStaffEmail = (row?.staff_email as string)?.trim().toLowerCase();
          if (rowStaffEmail !== email) return;
          const student_name = (row?.student_name as string) || 'A student';
          const student_email = (row?.student_email as string) || '';
          const requested_at = (row?.requested_at as string) || '';
          const reason = (row?.reason as string) || '';
          notifyNewAppointmentRequest({
            student_name: String(student_name).trim() || student_email || 'A student',
            student_email: String(student_email),
            requested_at: String(requested_at),
            reason: String(reason),
          });
          const timeStr = requested_at ? new Date(requested_at).toLocaleString() : '';
          const msg = timeStr
            ? `${student_name} requested an appointment for ${timeStr}.${reason ? ` Reason: ${reason}` : ''}`
            : `${student_name} requested an appointment.${reason ? ` Reason: ${reason}` : ''}`;
          Alert.alert('New appointment request', msg, [{ text: 'OK' }]);
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') subscribed.current = true;
      });

    return () => {
      subscribed.current = false;
      supabase.removeChannel(channel);
    };
  }, [user?.email, profile?.role]);

  return null;
}
