import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

export default function AdminManagementScreen() {
  const navigation = useNavigation<any>();

  const items: Array<{
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
    color: string;
    screen?: string;
  }> = [
    { icon: 'people', title: 'Student Management', subtitle: 'View all students from backend', color: '#059669', screen: 'AdminStudents' },
    { icon: 'school', title: 'Staff Management', subtitle: 'View all staff from backend', color: '#047857', screen: 'AdminStaff' },
    { icon: 'business', title: 'Department Setup', subtitle: 'Create and manage departments', color: '#8b5cf6' },
    { icon: 'calendar', title: 'Course & Schedule', subtitle: 'Manage courses, class schedules', color: '#f59e0b' },
    { icon: 'person-circle', title: 'Face Data Upload', subtitle: 'Upload face data for verification', color: '#ec4899' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Management</Text>
      {items.map((item) => (
        <TouchableOpacity
          key={item.title}
          style={styles.card}
          activeOpacity={0.8}
          onPress={() => item.screen && navigation.navigate(item.screen)}
        >
          <View style={[styles.iconWrap, { backgroundColor: item.color + '22' }]}>
            <Ionicons name={item.icon} size={24} color={item.color} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 100 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#f8fafc', marginBottom: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  cardSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
});
