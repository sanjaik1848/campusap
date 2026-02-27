import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { UserRole } from '../types/auth';
import { colors } from '../theme/colors';

const ROLES: { value: UserRole; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'student', label: 'Student', icon: 'school' },
  { value: 'staff', label: 'Staff', icon: 'person' },
  { value: 'admin', label: 'Admin', icon: 'shield-checkmark' },
];

export default function RegisterRoleScreen({ navigation }: any) {
  const [role, setRole] = useState<UserRole | null>(null);

  const handleNext = () => {
    if (!role) return;
    if (role === 'student') navigation.navigate('StudentRegister');
    else if (role === 'staff') navigation.navigate('StaffRegister');
    else navigation.navigate('AdminRegister');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoWrap}>
          <Ionicons name="person-add" size={36} color={colors.primary} />
        </View>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Select your role</Text>
      </View>

      {ROLES.map((r) => (
        <TouchableOpacity
          key={r.value}
          style={[styles.roleCard, role === r.value && styles.roleCardActive]}
          onPress={() => setRole(r.value)}
        >
          <View style={[styles.iconWrap, role === r.value && styles.iconWrapActive]}>
            <Ionicons name={r.icon} size={28} color={role === r.value ? '#fff' : colors.primary} />
          </View>
          <Text style={[styles.roleLabel, role === r.value && styles.roleLabelActive]}>{r.label}</Text>
          <Ionicons name="checkmark-circle" size={22} color={role === r.value ? colors.primary : 'transparent'} style={styles.check} />
        </TouchableOpacity>
      ))}

      {role === 'admin' && (
        <View style={styles.noteCard}>
          <Ionicons name="information-circle" size={20} color={colors.warning} />
          <Text style={styles.noteText}>Admin registration is usually restricted. Demo only.</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.button, !role && styles.buttonDisabled]}
        onPress={handleNext}
        disabled={!role}
      >
        <Text style={styles.buttonText}>Continue</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>Already have an account? Sign In</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 24, paddingTop: 80 },
  header: { alignItems: 'center', marginBottom: 36 },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 6 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundAlt,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleCardActive: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  iconWrapActive: { backgroundColor: colors.primary },
  roleLabel: { flex: 1, fontSize: 18, fontWeight: '600', color: colors.text },
  roleLabelActive: { color: colors.primary },
  check: { marginLeft: 8 },
  noteCard: {
    flexDirection: 'row',
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
    marginBottom: 16,
    gap: 10,
    alignItems: 'center',
  },
  noteText: { flex: 1, fontSize: 12, color: '#92400e' },
  button: { backgroundColor: colors.primary, borderRadius: 14, padding: 18, alignItems: 'center', marginTop: 24 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  backLink: { alignItems: 'center', marginTop: 24 },
  backText: { fontSize: 14, color: colors.textMuted },
});
