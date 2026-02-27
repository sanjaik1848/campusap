import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useClasses } from '../../contexts/ClassesContext';
import { colors } from '../../theme/colors';

export default function StaffReportsScreen() {
  const { classes, getAttendanceForClass } = useClasses();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Attendance Reports</Text>
      {classes.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No classes yet</Text>
          <Text style={styles.emptySubtext}>Create classes to see reports</Text>
        </View>
      ) : (
        classes.map((c) => {
          const present = getAttendanceForClass(c.id).length;
          const percent = present > 0 ? Math.round((present / Math.max(present, 1)) * 100) : 0;
          return (
            <View key={c.id} style={styles.card}>
              <Text style={styles.cardTitle}>{c.name}</Text>
              <Text style={styles.cardSubtitle}>{c.code} · {c.department}</Text>
              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{present}</Text>
                  <Text style={styles.statLabel}>Marked</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{percent}%</Text>
                  <Text style={styles.statLabel}>Rate</Text>
                </View>
              </View>
            </View>
          );
        })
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
    borderRadius: 18,
    padding: 22,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  cardSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  statsRow: { flexDirection: 'row', marginTop: 16, gap: 24 },
  stat: { flex: 1 },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  emptyBox: { alignItems: 'center', paddingVertical: 48 },
  emptyText: { fontSize: 16, color: colors.textSecondary, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
});
