import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { useClasses } from '../../contexts/ClassesContext';

export default function AdminClassroomsScreen() {
  const navigation = useNavigation<any>();
  const { classrooms, classes } = useClasses();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Classrooms</Text>
        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => navigation.navigate('CreateClassroom')}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.createBtnText}>Create Classroom</Text>
        </TouchableOpacity>
      </View>

      {classrooms.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="business-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>No classrooms yet</Text>
          <Text style={styles.emptyHint}>Create a classroom with geofencing and network IP. Staff can then create classes in it.</Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => navigation.navigate('CreateClassroom')}
          >
            <Text style={styles.emptyBtnText}>Create Classroom</Text>
          </TouchableOpacity>
        </View>
      ) : (
        classrooms.map((room) => {
          const classCount = classes.filter((c) => c.classroomId === room.id).length;
          return (
            <View key={room.id} style={styles.card}>
              <Text style={styles.cardTitle}>{room.name}</Text>
              <View style={styles.detailRow}>
                <Ionicons name="location" size={16} color={colors.textMuted} />
                <Text style={styles.detailText}>
                  {room.latitude.toFixed(4)}, {room.longitude.toFixed(4)} · {room.geofenceRadiusMeters}m radius
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="globe-outline" size={16} color={colors.textMuted} />
                <Text style={styles.detailText}>Network IP: {room.networkIp}</Text>
              </View>
              <Text style={styles.classCount}>{classCount} class{classCount !== 1 ? 'es' : ''} in this room</Text>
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
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 16, fontWeight: '600', color: colors.text, marginTop: 12 },
  emptyHint: { fontSize: 14, color: colors.textMuted, marginTop: 8, textAlign: 'center', paddingHorizontal: 24 },
  emptyBtn: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.primary,
    borderRadius: 12,
  },
  emptyBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  detailText: { fontSize: 13, color: colors.textSecondary },
  classCount: { fontSize: 12, color: colors.primary, marginTop: 12, fontWeight: '600' },
});
