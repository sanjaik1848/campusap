import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useClasses } from '../../contexts/ClassesContext';
import { colors } from '../../theme/colors';

export default function AdminAnalyticsScreen() {
  const { attendanceRecords, getStudentsGroupedByDeptYearSection } = useClasses();
  const grouped = getStudentsGroupedByDeptYearSection();

  const totalMarked = attendanceRecords.length;
  const deptStats = useMemo(() => {
    const map = new Map<string, number>();
    attendanceRecords.forEach((r) => {
      const key = r.department || 'Other';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [attendanceRecords]);
  const maxDept = Math.max(...deptStats.map((d) => d.count), 1);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Attendance Analytics</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Total check-ins</Text>
        <Text style={styles.bigPercent}>{totalMarked}</Text>
        <Text style={styles.cardSubtitle}>Attendance records in system</Text>
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>By department (marked)</Text>
      {deptStats.length === 0 ? (
        <Text style={styles.emptyText}>No attendance data yet</Text>
      ) : (
        deptStats.map((d) => (
          <View key={d.name} style={styles.row}>
            <Text style={styles.rowName}>{d.name}</Text>
            <View style={styles.progressBg}>
              <View style={[styles.progressFill, { width: `${(d.count / maxDept) * 100}%` }]} />
            </View>
            <Text style={styles.rowPercent}>{d.count}</Text>
          </View>
        ))
      )}

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>By section</Text>
      {grouped.length === 0 ? (
        <Text style={styles.emptyText}>No records yet</Text>
      ) : (
        grouped.map((g) => (
          <View key={g.key} style={styles.riskCard}>
            <Text style={styles.riskName}>{g.label}</Text>
            <Text style={styles.riskDetail}>{g.students.length} present</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 100 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 16 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 14, color: colors.textSecondary },
  bigPercent: { fontSize: 42, fontWeight: '700', color: colors.success, marginTop: 8 },
  cardSubtitle: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12 },
  rowName: { fontSize: 14, color: colors.text, width: 100 },
  progressBg: { flex: 1, height: 8, backgroundColor: colors.borderLight, borderRadius: 4, overflow: 'hidden', marginHorizontal: 8 },
  progressFill: { height: '100%', backgroundColor: colors.success, borderRadius: 4 },
  rowPercent: { fontSize: 14, fontWeight: '600', color: colors.text, width: 40 },
  riskCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  riskHigh: { borderColor: colors.error + '44' },
  riskRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  riskName: { fontSize: 15, fontWeight: '600', color: colors.text },
  riskBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  riskBadgeHigh: { backgroundColor: '#fee2e2' },
  riskBadgeMed: { backgroundColor: '#fef3c7' },
  riskBadgeText: { fontSize: 12, fontWeight: '600', color: colors.text, textTransform: 'capitalize' },
  riskDetail: { fontSize: 13, color: colors.textSecondary, marginTop: 8 },
  emptyText: { fontSize: 14, color: colors.textMuted, marginBottom: 12 },
});
