/**
 * Appointment requests: student books with staff (time + reason), staff accept/reject.
 */
import type { AppointmentRequest } from '../types/auth';
import { supabase, hasSupabase } from '../lib/supabase';

function rowToRequest(row: any): AppointmentRequest {
  return {
    id: row.id,
    student_email: row.student_email ?? '',
    student_name: row.student_name ?? '',
    staff_email: row.staff_email ?? '',
    requested_at: row.requested_at,
    reason: row.reason ?? '',
    status: row.status ?? 'pending',
    created_at: row.created_at ?? '',
    updated_at: row.updated_at ?? '',
  };
}

export async function createAppointmentRequest(
  studentEmail: string,
  studentName: string,
  staffEmail: string,
  requestedAt: Date,
  reason: string
): Promise<{ data: AppointmentRequest | null; error: string | null }> {
  if (!hasSupabase || !supabase) {
    return { data: null, error: 'Backend not connected.' };
  }
  const semail = studentEmail.trim().toLowerCase();
  const sname = studentName.trim() || semail;
  const staff = staffEmail.trim().toLowerCase();
  if (!semail || !staff) {
    return { data: null, error: 'Invalid email.' };
  }
  const { data, error } = await supabase
    .from('appointment_requests')
    .insert({
      student_email: semail,
      student_name: sname,
      staff_email: staff,
      requested_at: requestedAt.toISOString(),
      reason: (reason || '').trim() || 'No reason provided',
      status: 'pending',
    })
    .select()
    .single();
  if (error) {
    console.warn('[createAppointmentRequest]', error.message, error.code);
    return { data: null, error: error.message };
  }
  return { data: data ? rowToRequest(data) : null, error: null };
}

export async function fetchMyAppointments(studentEmail: string): Promise<AppointmentRequest[]> {
  if (!hasSupabase || !supabase) return [];
  const email = studentEmail.trim().toLowerCase();
  const { data, error } = await supabase
    .from('appointment_requests')
    .select('*')
    .eq('student_email', email)
    .order('requested_at', { ascending: false });
  if (error) {
    console.warn('[fetchMyAppointments]', error.message);
    return [];
  }
  return (data ?? []).map(rowToRequest);
}

export async function fetchAppointmentRequestsForStaff(staffEmail: string): Promise<AppointmentRequest[]> {
  if (!hasSupabase || !supabase) return [];
  const email = staffEmail.trim().toLowerCase();
  const { data, error } = await supabase
    .from('appointment_requests')
    .select('*')
    .eq('staff_email', email)
    .order('created_at', { ascending: false });
  if (error) {
    console.warn('[fetchAppointmentRequestsForStaff]', error.message);
    return [];
  }
  return (data ?? []).map(rowToRequest);
}

export async function respondToAppointment(
  requestId: string,
  staffEmail: string,
  status: 'accepted' | 'rejected'
): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { error } = await supabase
    .from('appointment_requests')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', requestId)
    .eq('staff_email', staffEmail.trim().toLowerCase());
  if (error) {
    console.warn('[respondToAppointment]', error.message);
    return false;
  }
  return true;
}
