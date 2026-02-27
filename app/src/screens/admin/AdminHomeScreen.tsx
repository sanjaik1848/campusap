import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useClasses } from '../../contexts/ClassesContext';
import { fetchAllStudents } from '../../services/studentsApi';
import { fetchAllStaff } from '../../services/staffApi';
import { colors } from '../../theme/colors';

export default function AdminHomeScreen() {
  const navigation = useNavigation<any>();
  const { profile, user } = useAuth();
  const { classes, classrooms, attendanceRecords, getStudentsGroupedByDeptYearSection, refreshFromBackend } = useClasses();
  const grouped = getStudentsGroupedByDeptYearSection();
  const name = profile?.full_name || user?.email?.split('@')[0] || 'Admin';

  const [studentCount, setStudentCount] = useState<number | null>(null);
  const [staffCount, setStaffCount] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadBackendCounts = useCallback(async () => {
    const [students, staff] = await Promise.all([fetchAllStudents(), fetchAllStaff('admin')]);
    setStudentCount(students.length);
    setStaffCount(staff.length);
  }, []);

  useEffect(() => {
    loadBackendCounts();
  }, [loadBackendCounts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshFromBackend(), loadBackendCounts()]);
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={32} color={colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.role}>Administrator</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Institution Overview</Text>
      <View style={styles.statsRow}>
        <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('AdminStudents')}>
          <Ionicons name="people" size={28} color={colors.primary} />
          <Text style={styles.statValue}>{studentCount !== null ? studentCount : '—'}</Text>
          <Text style={styles.statLabel}>Students</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('AdminStaff')}>
          <Ionicons name="school" size={28} color={colors.success} />
          <Text style={styles.statValue}>{staffCount !== null ? staffCount : '—'}</Text>
          <Text style={styles.statLabel}>Staff</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.statsRow}>
        <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('Classrooms')}>
          <Ionicons name="business" size={28} color={colors.primary} />
          <Text style={styles.statValue}>{classrooms.length}</Text>
          <Text style={styles.statLabel}>Classrooms</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('Classrooms')}>
          <Ionicons name="layers" size={28} color={colors.success} />
          <Text style={styles.statValue}>{classes.length}</Text>
          <Text style={styles.statLabel}>Classes</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="checkmark-done" size={28} color={colors.warning} />
          <Text style={styles.statValue}>{attendanceRecords.length}</Text>
          <Text style={styles.statLabel}>Attendance Marked</Text>
        </View>
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Students by Dept · Year · Section</Text>
      {grouped.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No attendance yet. Staff create classes and students mark attendance.</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('Classrooms')}>
            <Text style={styles.emptyBtnText}>View Attendance</Text>
          </TouchableOpacity>
        </View>
      ) : (
        grouped.map((g) => (
          <TouchableOpacity
            key={g.key}
            style={styles.deptCard}
            onPress={() => navigation.navigate('Classrooms')}
          >
            <Text style={styles.deptName}>{g.label}</Text>
            <Text style={styles.deptStat}>{g.students.length} students present</Text>
          </TouchableOpacity>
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
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.text, marginTop: 8 },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  deptCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  deptName: { fontSize: 16, fontWeight: '600', color: colors.text },
  deptRow: { flexDirection: 'row', marginTop: 8, gap: 16 },
  deptStat: { fontSize: 13, color: colors.textSecondary },
  deptAttendance: { fontSize: 14, fontWeight: '700', marginLeft: 'auto' },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 24,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyText: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  emptyBtn: { marginTop: 12, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: colors.primary, borderRadius: 10 },
  emptyBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});
