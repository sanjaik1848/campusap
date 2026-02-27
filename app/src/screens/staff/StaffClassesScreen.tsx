import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useClasses } from '../../contexts/ClassesContext';
import { colors } from '../../theme/colors';

export default function StaffClassesScreen() {
  const navigation = useNavigation<any>();
  const { classes, getAttendanceForClass, getClassroom } = useClasses();
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>My Classes</Text>
        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => navigation.navigate('CreateClass')}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.createBtnText}>Create Class</Text>
        </TouchableOpacity>
      </View>
      {classes.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="school-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No classes yet. Create one (admin must create classrooms first).</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('CreateClass')}>
            <Text style={styles.emptyBtnText}>Create Class</Text>
          </TouchableOpacity>
        </View>
      ) : (
        classes.map((c) => {
          const att = getAttendanceForClass(c.id);
          const room = getClassroom(c.classroomId);
          const percent = att.length > 0 ? Math.min(100, Math.round((att.length / 50) * 100)) : 0;
          return (
        <TouchableOpacity
          key={c.id}
          style={styles.card}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('StartClass', { classId: c.id, className: c.name, classroomId: c.classroomId })}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>{c.name}</Text>
            <View style={[styles.badge, percent >= 85 && styles.badgeGood]}>
              <Text style={styles.badgeText}>{percent}%</Text>
            </View>
          </View>
          <Text style={styles.cardCode}>{c.code} · {room?.name ?? 'Room'}</Text>
          <View style={styles.row}>
            <Ionicons name="time-outline" size={16} color={colors.textMuted} />
            <Text style={styles.cardTime}>{c.time}</Text>
          </View>
          <View style={styles.row}>
            <Ionicons name="people-outline" size={16} color={colors.textMuted} />
            <Text style={styles.cardCount}>{att.length} present</Text>
          </View>
          <TouchableOpacity
            style={styles.manualBtn}
            onPress={() => navigation.navigate('StartClass', { classId: c.id, className: c.name, classroomId: c.classroomId })}
          >
            <Ionicons name="play-outline" size={18} color={colors.primary} />
            <Text style={styles.manualBtnText}>Start Class</Text>
          </TouchableOpacity>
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  createBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 22,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  badge: { backgroundColor: '#fef3c7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgeGood: { backgroundColor: colors.primaryMuted },
  badgeText: { fontSize: 14, fontWeight: '600', color: colors.text },
  cardCode: { fontSize: 13, color: colors.textSecondary, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  cardTime: { fontSize: 14, color: colors.textSecondary },
  cardCount: { fontSize: 14, color: colors.textSecondary },
  manualBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: 8,
  },
  manualBtnText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', paddingHorizontal: 24 },
  emptyBtn: { marginTop: 20, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: colors.primary, borderRadius: 12 },
  emptyBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
