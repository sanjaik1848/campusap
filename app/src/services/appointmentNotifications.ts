/**
 * In-app notification when a new appointment request is created for staff.
 * Used with Supabase Realtime so staff see an alert and the Alerts list can refresh.
 */

type NewAppointmentPayload = { student_name: string; student_email: string; requested_at: string; reason: string };
type Listener = (payload: NewAppointmentPayload) => void;

const listeners: Set<Listener> = new Set();

export function addNewAppointmentListener(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notifyNewAppointmentRequest(payload: NewAppointmentPayload): void {
  listeners.forEach((fn) => {
    try {
      fn(payload);
    } catch (_) {}
  });
}
