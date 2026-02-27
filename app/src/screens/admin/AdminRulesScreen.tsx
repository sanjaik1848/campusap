import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

export default function AdminRulesScreen() {
  const items = [
    { icon: 'time', title: 'Attendance Rules', subtitle: 'Allowed time windows, min stay duration' },
    { icon: 'location', title: 'Geofencing', subtitle: 'Campus boundaries, allowed zones' },
    { icon: 'shield-checkmark', title: 'Access Control', subtitle: 'Role permissions, account locking' },
    { icon: 'notifications', title: 'Notification Control', subtitle: 'Broadcast messages, emergency alerts' },
    { icon: 'folder-open', title: 'Data Management', subtitle: 'Backup, restore, audit logs' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Rules & System Control</Text>
      {items.map((item) => (
        <TouchableOpacity key={item.title} style={styles.card} activeOpacity={0.8}>
          <View style={styles.iconWrap}>
            <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={22} color={colors.primary} />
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
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 16 },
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
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  cardSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
});
