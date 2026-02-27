import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { fetchAppointmentRequestsForStaff, respondToAppointment } from '../../services/appointmentsApi';
import { addNewAppointmentListener } from '../../services/appointmentNotifications';
import type { AppointmentRequest } from '../../types/auth';
import { colors } from '../../theme/colors';

export default function StaffAlertsScreen() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<AppointmentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const email = user?.email?.trim().toLowerCase() ?? '';
    setLoading(true);
    const list = await fetchAppointmentRequestsForStaff(email);
    setRequests(list);
    setLoading(false);
  }, [user?.email]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const unsubscribe = addNewAppointmentListener(() => {
      load();
    });
    return unsubscribe;
  }, [load]);

  const handleRespond = async (requestId: string, status: 'accepted' | 'rejected') => {
    const email = user?.email?.trim().toLowerCase();
    if (!email) return;
    setRespondingId(requestId);
    const ok = await respondToAppointment(requestId, email, status);
    setRespondingId(null);
    if (ok) load();
  };

  const pending = requests.filter((r) => r.status === 'pending');
  const past = requests.filter((r) => r.status !== 'pending');

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <Text style={styles.sectionTitle}>Appointment requests</Text>
      <Text style={styles.hint}>Students can book time with you. Accept or reject below.</Text>

      {loading && requests.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      ) : pending.length === 0 && past.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="calendar-outline" size={56} color={colors.textMuted} />
          <Text style={styles.emptyText}>No appointment requests yet</Text>
          <Text style={styles.emptySubtext}>Students can request appointments from the Staff tab in their app.</Text>
        </View>
      ) : (
        <>
          {pending.length > 0 && (
            <>
              <Text style={styles.subsectionTitle}>Pending</Text>
              {pending.map((r) => (
                <View key={r.id} style={styles.card}>
                  <Text style={styles.cardName}>{r.student_name}</Text>
                  <Text style={styles.cardEmail}>{r.student_email}</Text>
                  <Text style={styles.cardTime}>{new Date(r.requested_at).toLocaleString()}</Text>
                  <Text style={styles.cardReason}>{r.reason || 'No reason given'}</Text>
                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={[styles.acceptBtn, respondingId === r.id && styles.btnDisabled]}
                      onPress={() => handleRespond(r.id, 'accepted')}
                      disabled={!!respondingId}
                    >
                      {respondingId === r.id ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <>
                          <Ionicons name="checkmark" size={18} color="#fff" />
                          <Text style={styles.acceptBtnText}>Accept</Text>
                        </>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.rejectBtn, respondingId === r.id && styles.btnDisabled]}
                      onPress={() => handleRespond(r.id, 'rejected')}
                      disabled={!!respondingId}
                    >
                      <Ionicons name="close" size={18} color="#fff" />
                      <Text style={styles.rejectBtnText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </>
          )}
          {past.length > 0 && (
            <>
              <Text style={[styles.subsectionTitle, { marginTop: 24 }]}>Past</Text>
              {past.map((r) => (
                <View key={r.id} style={[styles.card, styles.cardPast]}>
                  <Text style={styles.cardName}>{r.student_name}</Text>
                  <Text style={styles.cardEmail}>{r.student_email}</Text>
                  <Text style={styles.cardTime}>{new Date(r.requested_at).toLocaleString()}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: r.status === 'accepted' ? colors.success + '25' : colors.error + '25' }]}>
                    <Text style={[styles.statusText, { color: r.status === 'accepted' ? colors.success : colors.error }]}>{r.status}</Text>
                  </View>
                </View>
              ))}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 100 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 8 },
  hint: { fontSize: 13, color: colors.textMuted, marginBottom: 16 },
  loadingBox: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 20 },
  loadingText: { fontSize: 14, color: colors.textMuted },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 16 },
  emptySubtext: { fontSize: 13, color: colors.textMuted, marginTop: 8, textAlign: 'center', paddingHorizontal: 24 },
  subsectionTitle: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPast: { opacity: 0.85 },
  cardName: { fontSize: 16, fontWeight: '600', color: colors.text },
  cardEmail: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  cardTime: { fontSize: 13, color: colors.primary, marginTop: 6 },
  cardReason: { fontSize: 13, color: colors.text, marginTop: 8 },
  cardActions: { flexDirection: 'row', marginTop: 14, gap: 12 },
  acceptBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.success,
  },
  acceptBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.error,
  },
  rejectBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  btnDisabled: { opacity: 0.6 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginTop: 10 },
  statusText: { fontSize: 12, fontWeight: '600' },
});
