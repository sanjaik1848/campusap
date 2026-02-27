import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useClasses } from '../../contexts/ClassesContext';
import { colors } from '../../theme/colors';

const STATUS_COLORS = {
  present: colors.success,
  absent: colors.error,
  late: colors.warning,
};

export default function StudentHistoryScreen() {
  const { user } = useAuth();
  const { attendanceRecords } = useClasses();

  const myRecords = useMemo(
    () =>
      attendanceRecords
        .filter((r) => r.studentEmail === user?.email)
        .sort((a, b) => (b.timestamp > a.timestamp ? 1 : -1)),
    [attendanceRecords, user?.email]
  );

  const thisMonth = useMemo(() => {
    const now = new Date();
    const monthRecords = myRecords.filter((r) => {
      const d = new Date(r.timestamp);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    return { present: monthRecords.length, total: monthRecords.length };
  }, [myRecords]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>This Month</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: colors.success }]} />
            <Text style={styles.summaryValue}>{thisMonth.present}</Text>
            <Text style={styles.summaryLabel}>Present</Text>
          </View>
        </View>
        <Text style={styles.summaryTotal}>{thisMonth.total} check-ins</Text>
      </View>

      <Text style={styles.sectionTitle}>Attendance Log</Text>
      {myRecords.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="calendar-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No attendance records yet</Text>
          <Text style={styles.emptySubtext}>Mark attendance from the Home screen</Text>
        </View>
      ) : (
        myRecords.map((r) => (
          <View key={r.id} style={styles.historyRow}>
            <View style={[styles.statusIcon, { backgroundColor: STATUS_COLORS.present + '22' }]}>
              <Ionicons name="checkmark-circle" size={20} color={STATUS_COLORS.present} />
            </View>
            <View style={styles.historyInfo}>
              <Text style={styles.historySubject}>{r.className}</Text>
              <Text style={styles.historyDate}>{r.timestamp}</Text>
            </View>
            <View style={[styles.historyBadge, { backgroundColor: STATUS_COLORS.present + '22' }]}>
              <Text style={[styles.historyBadgeText, { color: STATUS_COLORS.present }]}>present</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 100 },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#f8fafc',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  summaryTotal: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  historyInfo: {
    flex: 1,
  },
  historySubject: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  historyDate: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  historyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  historyBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  emptyBox: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
});
