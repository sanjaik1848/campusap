import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Linking, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { fetchAllStudents } from '../../services/studentsApi';
import { fetchLiveLocations, isLiveLocationFresh, type LiveLocation } from '../../services/studentsBackend';
import type { Profile } from '../../types/auth';
import { colors } from '../../theme/colors';

function openInMaps(lat: number, lng: number) {
  const url = Platform.OS === 'ios'
    ? `https://maps.apple.com/?q=${lat},${lng}`
    : `https://www.google.com/maps?q=${lat},${lng}`;
  Linking.openURL(url).catch(() => {});
}

export default function AdminStudentsScreen() {
  const navigation = useNavigation<any>();
  const [students, setStudents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveLocations, setLiveLocations] = useState<Record<string, LiveLocation>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const list = await fetchAllStudents();
    setStudents(list);
    setLoading(false);
    if (list.length > 0) {
      const emails = list.map((s) => s.email?.trim().toLowerCase()).filter(Boolean);
      fetchLiveLocations(emails).then(setLiveLocations);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const emails = students.map((s) => s.email?.trim().toLowerCase()).filter(Boolean);
  useEffect(() => {
    if (emails.length === 0) return;
    const t = setInterval(() => fetchLiveLocations(emails).then(setLiveLocations), 15000);
    return () => clearInterval(t);
  }, [emails.join(',')]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>
      <Text style={styles.title}>All students</Text>
      <Text style={styles.hint}>Data from backend. Pull to refresh.</Text>

      {loading && students.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      ) : students.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No students in the system yet</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {students.map((s) => {
            const email = s.email?.trim().toLowerCase() || '';
            const name = s.full_name || email || 'Student';
            const meta = [s.student_id, s.department, s.year && s.section ? `Y${s.year} Sec ${s.section}` : s.year || s.section].filter(Boolean).join(' · ');
            const live = liveLocations[email];
            const hasLocation = live && isLiveLocationFresh(live.updated_at);
            return (
              <View key={s.id} style={styles.card}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={22} color={colors.primary} />
                </View>
                <View style={styles.body}>
                  <Text style={styles.name} numberOfLines={1}>{name}</Text>
                  <Text style={styles.email} numberOfLines={1}>{s.email}</Text>
                  {meta ? <Text style={styles.meta}>{meta}</Text> : null}
                  {hasLocation ? (
                    <TouchableOpacity style={styles.mapLink} onPress={() => openInMaps(live.latitude, live.longitude)}>
                      <Ionicons name="location" size={16} color={colors.primary} />
                      <Text style={styles.mapLinkText}>View location</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.noLoc}>Location not available</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 56, paddingBottom: 100 },
  backBtn: { marginBottom: 16 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 8 },
  hint: { fontSize: 13, color: colors.textMuted, marginBottom: 20 },
  loadingBox: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 24 },
  loadingText: { fontSize: 14, color: colors.textMuted },
  emptyBox: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 15, color: colors.textSecondary, marginTop: 12 },
  list: { gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  body: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  email: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  mapLink: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 },
  mapLinkText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  noLoc: { fontSize: 12, color: colors.textMuted, marginTop: 6 },
});
