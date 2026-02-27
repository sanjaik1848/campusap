import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Platform,
  Linking,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchAllStaff } from '../../services/staffApi';
import {
  createAppointmentRequest,
  fetchMyAppointments,
} from '../../services/appointmentsApi';
import type { Profile } from '../../types/auth';
import type { AppointmentRequest } from '../../types/auth';
import { colors } from '../../theme/colors';

function openInMaps(latitude: number, longitude: number) {
  const url =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?q=${latitude},${longitude}`
      : `https://www.google.com/maps?q=${latitude},${longitude}`;
  Linking.canOpenURL(url)
    .then((supported) => {
      if (supported) Linking.openURL(url);
      else Linking.openURL(`https://www.google.com/maps?q=${latitude},${longitude}`);
    })
    .catch(() => Alert.alert('Error', 'Could not open maps.'));
}

export default function StudentStaffScreen() {
  const { user, profile } = useAuth();
  const [staff, setStaff] = useState<Profile[]>([]);
  const [myAppointments, setMyAppointments] = useState<AppointmentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingFor, setBookingFor] = useState<Profile | null>(null);
  const [bookDateTime, setBookDateTime] = useState('');
  const [bookReason, setBookReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const email = user?.email?.trim().toLowerCase() ?? '';
    const [staffList, appointments] = await Promise.all([
      fetchAllStaff('student'),
      email ? fetchMyAppointments(email) : Promise.resolve([]),
    ]);
    setStaff(staffList);
    setMyAppointments(appointments);
    setLoading(false);
  }, [user?.email]);

  useEffect(() => {
    load();
  }, [load]);

  const handleBookAppointment = async () => {
    if (!bookingFor || !bookDateTime.trim() || !user?.email) return;
    const reason = bookReason.trim() || 'No reason provided';
    const requestedAt = new Date(bookDateTime);
    if (isNaN(requestedAt.getTime())) {
      Alert.alert('Invalid date/time', 'Please enter a valid date and time.');
      return;
    }
    setSubmitting(true);
    const name = profile?.full_name || user.email.split('@')[0] || 'Student';
    const result = await createAppointmentRequest(
      user.email,
      name,
      bookingFor.email,
      requestedAt,
      reason
    );
    setSubmitting(false);
    setBookingFor(null);
    setBookDateTime('');
    setBookReason('');
    if (result.error) {
      Alert.alert('Could not send', result.error);
      return;
    }
    if (result.data) {
      Alert.alert('Request sent', 'The staff will be notified. Check back for accept/reject.');
      load();
    } else {
      Alert.alert('Error', 'Could not send appointment request.');
    }
  };

  const hasOfficeLocation = (s: Profile) =>
    typeof s.office_latitude === 'number' && typeof s.office_longitude === 'number';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <Text style={styles.sectionTitle}>Campus staff</Text>
      <Text style={styles.hint}>View location and book an appointment with staff.</Text>

      {loading && staff.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading staff…</Text>
        </View>
      ) : staff.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No staff listed yet</Text>
        </View>
      ) : (
        <View style={styles.staffList}>
          {staff.map((s) => (
            <View key={s.id} style={styles.staffCard}>
              <View style={styles.staffAvatar}>
                <Ionicons name="person" size={24} color={colors.primary} />
              </View>
              <View style={styles.staffBody}>
                <Text style={styles.staffName}>{s.full_name || s.email}</Text>
                <Text style={styles.staffMeta}>
                  {[s.designation, s.department].filter(Boolean).join(' · ') || s.email}
                </Text>
                <View style={styles.staffActions}>
                  {hasOfficeLocation(s) ? (
                    <TouchableOpacity
                      style={styles.locationBtn}
                      onPress={() => openInMaps(s.office_latitude!, s.office_longitude!)}
                    >
                      <Ionicons name="location" size={18} color={colors.primary} />
                      <Text style={styles.locationBtnText}>View location</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.noLocation}>Location not set</Text>
                  )}
                  <TouchableOpacity
                    style={styles.bookBtn}
                    onPress={() => setBookingFor(s)}
                  >
                    <Ionicons name="calendar" size={18} color="#fff" />
                    <Text style={styles.bookBtnText}>Book appointment</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      <Text style={[styles.sectionTitle, styles.sectionTitleSecond]}>My appointments</Text>
      {myAppointments.length === 0 ? (
        <Text style={styles.emptySubtext}>No appointments yet. Book one above.</Text>
      ) : (
        myAppointments.map((a) => (
          <View key={a.id} style={styles.appointmentCard}>
            <Text style={styles.appointmentStaff}>{a.staff_email}</Text>
            <Text style={styles.appointmentTime}>
              {new Date(a.requested_at).toLocaleString()} · {a.reason || '—'}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: a.status === 'pending' ? colors.warning + '30' : a.status === 'accepted' ? colors.success + '30' : colors.error + '30' }]}>
              <Text style={[styles.statusText, { color: a.status === 'pending' ? colors.warning : a.status === 'accepted' ? colors.success : colors.error }]}>
                {a.status}
              </Text>
            </View>
          </View>
        ))
      )}

      <Modal visible={!!bookingFor} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              Book appointment with {bookingFor?.full_name || bookingFor?.email}
            </Text>
            <Text style={styles.modalLabel}>Date & time (e.g. 2025-02-25 14:30)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="2025-02-25 14:30"
              placeholderTextColor={colors.textMuted}
              value={bookDateTime}
              onChangeText={setBookDateTime}
            />
            <Text style={styles.modalLabel}>Reason</Text>
            <TextInput
              style={[styles.modalInput, styles.modalInputArea]}
              placeholder="Reason for appointment..."
              placeholderTextColor={colors.textMuted}
              value={bookReason}
              onChangeText={setBookReason}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => {
                  setBookingFor(null);
                  setBookDateTime('');
                  setBookReason('');
                }}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSubmit, submitting && styles.modalSubmitDisabled]}
                onPress={handleBookAppointment}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.modalSubmitText}>Send request</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 100 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 8 },
  sectionTitleSecond: { marginTop: 28 },
  hint: { fontSize: 13, color: colors.textMuted, marginBottom: 16 },
  loadingBox: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 20 },
  loadingText: { fontSize: 14, color: colors.textMuted },
  emptyBox: { alignItems: 'center', paddingVertical: 32 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: colors.textMuted, marginTop: 8 },
  staffList: { marginBottom: 8 },
  staffCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  staffAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  staffBody: { flex: 1 },
  staffName: { fontSize: 16, fontWeight: '600', color: colors.text },
  staffMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  staffActions: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 12, flexWrap: 'wrap' },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.primaryMuted,
  },
  locationBtnText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  noLocation: { fontSize: 13, color: colors.textMuted },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  bookBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  appointmentCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  appointmentStaff: { fontSize: 15, fontWeight: '600', color: colors.text },
  appointmentTime: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginTop: 8 },
  statusText: { fontSize: 12, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 16 },
  modalLabel: { fontSize: 13, fontWeight: '500', color: colors.textSecondary, marginBottom: 6 },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: colors.text,
    marginBottom: 12,
  },
  modalInputArea: { minHeight: 80, textAlignVertical: 'top' },
  modalButtons: { flexDirection: 'row', marginTop: 8, gap: 12 },
  modalCancel: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  modalCancelText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  modalSubmit: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  modalSubmitDisabled: { opacity: 0.7 },
  modalSubmitText: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
