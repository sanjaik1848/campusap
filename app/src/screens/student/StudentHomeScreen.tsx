import React, { useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useClasses } from '../../contexts/ClassesContext';
import { useAttendanceSession } from '../../contexts/AttendanceSessionContext';
import { useLiveLocation } from '../../contexts/LiveLocationContext';
import { colors } from '../../theme/colors';

function sameClass(
  cls: { department?: string; year?: string; section?: string },
  profile: { department?: string; year?: string; section?: string } | null
): boolean {
  if (!profile) return false;
  const n = (s: string | undefined) => (s ?? '').toString().trim().toLowerCase();
  return n(cls.department) === n(profile.department) && n(cls.year) === n(profile.year) && n(cls.section) === n(profile.section);
}

const STATUS_COLORS = {
  present: colors.success,
  absent: colors.error,
  late: colors.warning,
};

export default function StudentHomeScreen() {
  const navigation = useNavigation<any>();
  const { profile, user, refreshProfile } = useAuth();
  const { attendanceRecords, getClass } = useClasses();
  const { session } = useAttendanceSession();
  const { sharing: liveLocationSharing } = useLiveLocation();
  const name = profile?.full_name || user?.email?.split('@')[0] || 'Student';

  const activeClass = session ? getClass(session.classId) : undefined;
  const sessionForMyBatch =
    session &&
    (!activeClass || (!profile?.department && !profile?.year && !profile?.section) || sameClass(activeClass, profile))
      ? session
      : null;

  // If we have user but profile is missing (e.g. DB trigger ran late), refetch once
  useEffect(() => {
    if (user && !profile) refreshProfile();
  }, [user?.id, profile, refreshProfile]);

  const myRecords = useMemo(
    () => attendanceRecords.filter((r) => r.studentEmail === user?.email),
    [attendanceRecords, user?.email]
  );
  const todayRecord = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return myRecords.find((r) => r.timestamp.startsWith(today) || r.timestamp.includes(today));
  }, [myRecords]);
  const attendancePercent = useMemo(() => {
    if (myRecords.length === 0) return 0;
    const total = myRecords.length + Math.min(myRecords.length, 5);
    return Math.round((myRecords.length / total) * 100);
  }, [myRecords]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.id}>{profile?.student_id || user?.email || '—'}</Text>
            <Text style={styles.dept}>{profile?.department || '—'}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.courseRow}>
          <Ionicons name="school" size={18} color={colors.primary} />
          <Text style={styles.course}>{profile?.course || '—'} · Year {profile?.year || '—'} · Sec {profile?.section || '—'}</Text>
        </View>
        {liveLocationSharing && (
          <View style={styles.liveLocationRow}>
            <Ionicons name="location" size={18} color={colors.success} />
            <Text style={styles.liveLocationText}>Sharing live location with staff</Text>
          </View>
        )}
        <View style={styles.divider} />
        <View style={styles.attendanceRow}>
          <Text style={styles.attendanceLabel}>Attendance (marked)</Text>
          <Text style={[styles.attendancePercent, { color: attendancePercent >= 75 ? colors.success : attendancePercent > 0 ? colors.warning : colors.textMuted }]}>
            {attendancePercent}%
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.markAttendanceCard}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('MarkAttendance')}
      >
        <View style={styles.markAttendanceInner}>
          <View style={styles.markAttendanceIcon}>
            <Ionicons name="scan" size={28} color={colors.primary} />
          </View>
          <View style={styles.markAttendanceText}>
            <Text style={styles.markAttendanceTitle}>Mark Attendance</Text>
            <Text style={styles.markAttendanceSubtitle}>
              {sessionForMyBatch
                ? `${sessionForMyBatch.className} is live – tap to mark`
                : session && activeClass && profile
                  ? 'No class for your batch right now'
                  : 'Face verification + GPS validation'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
        </View>
      </TouchableOpacity>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Today's Status</Text>
        {todayRecord ? (
          <>
            <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS.present + '20' }]}>
              <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS.present }]} />
              <Text style={[styles.statusText, { color: STATUS_COLORS.present }]}>Present</Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="time-outline" size={18} color={colors.textMuted} />
              <Text style={styles.detailText}>{todayRecord.timestamp}</Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="book-outline" size={18} color={colors.textMuted} />
              <Text style={styles.detailText}>{todayRecord.className}</Text>
            </View>
          </>
        ) : (
          <>
            <View style={[styles.statusBadge, { backgroundColor: colors.textMuted + '20' }]}>
              <View style={[styles.statusDot, { backgroundColor: colors.textMuted }]} />
              <Text style={[styles.statusText, { color: colors.textMuted }]}>Not marked yet</Text>
            </View>
            <Text style={styles.detailText}>Mark attendance from the button above.</Text>
          </>
        )}
      </View>

      <View style={styles.campusCard}>
        <View style={styles.campusRow}>
          <View style={[styles.campusDot, { backgroundColor: colors.success }]} />
          <Text style={styles.campusLabel}>Inside campus</Text>
        </View>
        <Text style={styles.campusZone}>Allowed zone: Main Building</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 100 },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: { marginLeft: 18, flex: 1 },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
  id: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  dept: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.borderLight, marginVertical: 16 },
  courseRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  course: { fontSize: 14, color: colors.textSecondary },
  liveLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  liveLocationText: { fontSize: 13, color: colors.success, fontWeight: '500' },
  attendanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.borderLight },
  attendanceLabel: { fontSize: 14, fontWeight: '500', color: colors.textSecondary },
  attendancePercent: { fontSize: 20, fontWeight: '700' },
  markAttendanceCard: {
    backgroundColor: colors.primaryMuted,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.primary + '60',
  },
  markAttendanceInner: { flexDirection: 'row', alignItems: 'center' },
  markAttendanceIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 18,
  },
  markAttendanceText: { flex: 1 },
  markAttendanceTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  markAttendanceSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 14 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 18,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statusText: { fontSize: 14, fontWeight: '600' },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  detailText: { fontSize: 14, color: colors.textSecondary },
  campusCard: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: 16,
    padding: 20,
    marginTop: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  campusRow: { flexDirection: 'row', alignItems: 'center' },
  campusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  campusLabel: { fontSize: 15, fontWeight: '600', color: colors.success },
  campusZone: { fontSize: 13, color: colors.textMuted, marginTop: 8 },
});
