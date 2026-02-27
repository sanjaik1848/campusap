import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useClasses } from '../../contexts/ClassesContext';
import { colors } from '../../theme/colors';

export default function StaffHomeScreen() {
  const navigation = useNavigation<any>();
  const { profile, user } = useAuth();
  const { classes, attendanceRecords, getAttendanceForClass } = useClasses();
  const name = profile?.full_name || user?.email?.split('@')[0] || 'Staff';
  const hasOfficeLocation = typeof profile?.office_latitude === 'number' && typeof profile?.office_longitude === 'number';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.role}>{profile?.designation || 'Staff'} · {profile?.department || '—'}</Text>
          </View>
        </View>
      </View>

      {!hasOfficeLocation && (
        <TouchableOpacity
          style={styles.locationPromptCard}
          onPress={() => (navigation as any).navigate('Settings')}
          activeOpacity={0.9}
        >
          <Ionicons name="location" size={28} color={colors.primary} />
          <View style={styles.locationPromptText}>
            <Text style={styles.locationPromptTitle}>Turn on your location</Text>
            <Text style={styles.locationPromptSubtitle}>
              Set your office location so students and admins can find you. Only they can see it—other staff cannot.
            </Text>
            <Text style={styles.locationPromptAction}>Tap to set in Settings →</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.primary} />
        </TouchableOpacity>
      )}

      <Text style={styles.sectionTitle}>Class Overview</Text>
      {classes.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="school-outline" size={40} color={colors.textMuted} />
          <Text style={styles.emptyText}>No classes yet</Text>
          <Text style={styles.emptySubtext}>Create a class from the Classes tab</Text>
        </View>
      ) : (
        classes.map((c) => {
          const present = getAttendanceForClass(c.id).length;
          const total = present;
          const percent = total > 0 ? Math.round((present / total) * 100) : 0;
          return (
            <TouchableOpacity
              key={c.id}
              style={styles.classCard}
              activeOpacity={0.8}
              onPress={() => (navigation as any).navigate('ClassDetail', { classId: c.id, className: c.name })}
            >
              <View style={styles.classHeader}>
                <Text style={styles.className}>{c.name}</Text>
                <Text style={styles.classPercent}>{percent}%</Text>
              </View>
              <Text style={styles.classCode}>{c.code} · {c.time}</Text>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${Math.min(percent, 100)}%` }]} />
              </View>
              <Text style={styles.classCount}>{present} marked · Tap to view students & location</Text>
            </TouchableOpacity>
          );
        })
      )}

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Recent Attendance</Text>
      {attendanceRecords.length === 0 ? (
        <Text style={styles.emptySubtext}>No attendance marked yet</Text>
      ) : (
        attendanceRecords.slice(0, 8).map((s) => (
          <View key={s.id} style={styles.presenceRow}>
            <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
            <View style={styles.presenceInfo}>
              <Text style={styles.presenceName}>{s.studentName}</Text>
              <Text style={styles.presenceDetail}>{s.className} · {s.timestamp}</Text>
            </View>
            <Text style={[styles.statusBadge, { color: colors.success }]}>present</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 100 },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: { marginLeft: 16 },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  role: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  locationPromptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryMuted,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },
  locationPromptText: { flex: 1, marginLeft: 14 },
  locationPromptTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  locationPromptSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  locationPromptAction: { fontSize: 13, fontWeight: '600', color: colors.primary, marginTop: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#f8fafc', marginBottom: 12 },
  classCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  classHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  className: { fontSize: 16, fontWeight: '600', color: colors.text },
  classPercent: { fontSize: 16, fontWeight: '700', color: colors.success },
  classCode: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  progressBar: { height: 6, backgroundColor: colors.borderLight, borderRadius: 3, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.success, borderRadius: 3 },
  classCount: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
  presenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 12 },
  presenceInfo: { flex: 1 },
  presenceName: { fontSize: 15, fontWeight: '600', color: colors.text },
  presenceDetail: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  statusBadge: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  emptyBox: { alignItems: 'center', paddingVertical: 32, marginBottom: 16 },
  emptyText: { fontSize: 15, color: colors.textSecondary, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
});
