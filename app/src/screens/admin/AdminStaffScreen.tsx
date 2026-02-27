import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Linking, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { fetchAllStaff } from '../../services/staffApi';
import type { Profile } from '../../types/auth';
import { colors } from '../../theme/colors';

function openInMaps(lat: number, lng: number) {
  const url = Platform.OS === 'ios'
    ? `https://maps.apple.com/?q=${lat},${lng}`
    : `https://www.google.com/maps?q=${lat},${lng}`;
  Linking.openURL(url).catch(() => {});
}

export default function AdminStaffScreen() {
  const navigation = useNavigation<any>();
  const [staff, setStaff] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await fetchAllStaff('admin');
    setStaff(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const hasOfficeLocation = (p: Profile) =>
    typeof p.office_latitude === 'number' && typeof p.office_longitude === 'number';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </TouchableOpacity>
      <Text style={styles.title}>All staff</Text>
      <Text style={styles.hint}>Data from backend. Admins can see staff office location.</Text>

      {loading && staff.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      ) : staff.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No staff in the system yet</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {staff.map((s) => {
            const name = s.full_name || s.email || 'Staff';
            const meta = [s.staff_id, s.department, s.designation].filter(Boolean).join(' · ');
            return (
              <View key={s.id} style={styles.card}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={22} color={colors.primary} />
                </View>
                <View style={styles.body}>
                  <Text style={styles.name} numberOfLines={1}>{name}</Text>
                  <Text style={styles.email} numberOfLines={1}>{s.email}</Text>
                  {meta ? <Text style={styles.meta}>{meta}</Text> : null}
                  {s.phone ? <Text style={styles.phone}>{s.phone}</Text> : null}
                  {hasOfficeLocation(s) ? (
                    <TouchableOpacity
                      style={styles.mapLink}
                      onPress={() => openInMaps(s.office_latitude!, s.office_longitude!)}
                    >
                      <Ionicons name="location" size={16} color={colors.primary} />
                      <Text style={styles.mapLinkText}>View office location</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.noLoc}>Office location not set</Text>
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
  phone: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  mapLink: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 },
  mapLinkText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  noLoc: { fontSize: 12, color: colors.textMuted, marginTop: 6 },
});
