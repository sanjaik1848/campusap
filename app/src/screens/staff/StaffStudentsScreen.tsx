import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Linking, Platform, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useClasses } from '../../contexts/ClassesContext';
import { useAllStudents, type StudentEntry } from '../../hooks/useAllStudents';
import { fetchLiveLocations, isLiveLocationFresh, type LiveLocation } from '../../services/studentsBackend';
import { colors } from '../../theme/colors';

function isProfile(s: any): s is { full_name: string | null; email: string; student_id?: string; department?: string; year?: string; section?: string } {
  return s && typeof s.full_name !== 'undefined';
}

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

export default function StaffStudentsScreen() {
  const navigation = useNavigation<any>();
  const { classes, getAttendanceForClass, refreshFromBackend } = useClasses();
  const { students: allStudents, loading: studentsLoading, refresh, fromSupabase } = useAllStudents();
  const [liveLocations, setLiveLocations] = useState<Record<string, LiveLocation>>({});

  const emails = useMemo(() => allStudents.map((s) => (s as { email: string }).email?.trim().toLowerCase()).filter(Boolean), [allStudents]);
  useEffect(() => {
    if (emails.length === 0) return;
    fetchLiveLocations(emails).then(setLiveLocations);
    const t = setInterval(() => fetchLiveLocations(emails).then(setLiveLocations), 15000);
    return () => clearInterval(t);
  }, [emails.join(',')]);

  const onRefresh = async () => {
    await Promise.all([refresh(), refreshFromBackend()]);
    if (emails.length > 0) fetchLiveLocations(emails).then(setLiveLocations);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={studentsLoading} onRefresh={onRefresh} />}
    >
      <Text style={styles.sectionTitle}>All students</Text>
      <Text style={styles.hint}>
        {fromSupabase ? 'All created student accounts (from registration).' : 'Students from class rosters and attendance (no backend).'}
      </Text>
      {studentsLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading students…</Text>
        </View>
      ) : allStudents.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={40} color={colors.textMuted} />
          <Text style={styles.emptySubtext}>No students yet. They appear here when they register or are added to a class.</Text>
        </View>
      ) : (
        <View style={styles.allStudentsList}>
          {allStudents.map((s) => {
            const email = (s as { email: string }).email?.trim().toLowerCase() || '';
            const name = (isProfile(s) ? s.full_name || email : (s as StudentEntry).full_name || email) || email || 'Student';
            const studentId = isProfile(s) ? s.student_id : (s as StudentEntry).student_id;
            const dept = isProfile(s) ? s.department : (s as StudentEntry).department;
            const year = isProfile(s) ? s.year : (s as StudentEntry).year;
            const section = isProfile(s) ? s.section : (s as StudentEntry).section;
            const meta = [studentId, dept, year && section ? `Y${year} Sec ${section}` : year || section].filter(Boolean).join(' · ');
            const live = liveLocations[email];
            const hasLocation = live && isLiveLocationFresh(live.updated_at);
            return (
              <View key={(s as any).id || email} style={styles.studentCard}>
                <View style={styles.studentAvatar}>
                  <Ionicons name="person" size={22} color={colors.primary} />
                </View>
                <View style={styles.studentBody}>
                  <Text style={styles.studentName} numberOfLines={1}>{name || email || 'Student'}</Text>
                  <Text style={styles.studentEmail} numberOfLines={1}>{email || '—'}</Text>
                  {meta ? <Text style={styles.studentMeta}>{meta}</Text> : null}
                  {hasLocation ? (
                    <TouchableOpacity
                      style={styles.mapLink}
                      onPress={() => openInMaps(live.latitude, live.longitude)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="location" size={18} color={colors.primary} />
                      <Text style={styles.mapLinkText}>View location on Google Maps</Text>
                      <Ionicons name="open-outline" size={16} color={colors.primary} />
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.noLocationText}>Location not available</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <Text style={[styles.sectionTitle, styles.sectionTitleSecond]}>Students by class</Text>
      <Text style={styles.hint}>Tap a class to see all students, their location (open in Google Maps), and add reports.</Text>
      {classes.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No classes yet</Text>
          <Text style={styles.emptySubtext}>Create classes from the Classes tab. Students appear when they mark attendance.</Text>
        </View>
      ) : (
        classes.map((c) => {
          const count = getAttendanceForClass(c.id).length;
          return (
            <TouchableOpacity
              key={c.id}
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('ClassDetail', { classId: c.id, className: c.name })}
            >
              <View style={styles.cardRow}>
                <View style={styles.iconWrap}>
                  <Ionicons name="people" size={28} color={colors.primary} />
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{c.name}</Text>
                  <Text style={styles.cardSubtitle}>{c.code} · {c.department}</Text>
                  <Text style={styles.cardMeta}>{count} student{count !== 1 ? 's' : ''} · Tap to view & add reports</Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
              </View>
            </TouchableOpacity>
          );
        })
      )}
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
  allStudentsList: { marginBottom: 8 },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  studentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  studentBody: { flex: 1 },
  studentName: { fontSize: 16, fontWeight: '600', color: colors.text },
  studentEmail: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  studentMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  mapLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 8,
    gap: 6,
  },
  mapLinkText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  noLocationText: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
  emptyBox: { alignItems: 'center', paddingVertical: 32 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: colors.textMuted, marginTop: 4, textAlign: 'center', paddingHorizontal: 24 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  cardSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  cardMeta: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
});
