import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { hasSupabase, checkSupabaseConnection } from '../lib/supabase';
import type { UserRole } from '../types/auth';
import { colors } from '../theme/colors';

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'Student' },
  { value: 'staff', label: 'Staff' },
  { value: 'admin', label: 'Admin' },
];

export default function LoginScreen({ navigation }: any) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [loading, setLoading] = useState(false);
  const [supabaseStatus, setSupabaseStatus] = useState<{
    configured: boolean;
    connected: boolean;
    checking?: boolean;
    error?: string;
  }>({ configured: false, connected: false });

  useEffect(() => {
    const check = async () => {
      if (!hasSupabase) {
        setSupabaseStatus({ configured: false, connected: false });
        return;
      }
      setSupabaseStatus((s) => ({ ...s, configured: true, checking: true }));
      const result = await checkSupabaseConnection();
      setSupabaseStatus({
        configured: result.configured,
        connected: result.connected,
        checking: false,
        error: result.error,
      });
    };
    check();
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }
    setLoading(true);
    const { error } = await signIn(email.trim().toLowerCase(), password, role);
    setLoading(false);
    if (error) Alert.alert('Login Failed', error.message);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <View style={styles.logoWrap}>
          <Ionicons name="school" size={40} color={colors.primary} />
        </View>
        <Text style={styles.title}>Smart Campus Connect</Text>
        <Text style={styles.subtitle}>Intelligent Attendance & Monitoring</Text>
      </View>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.textMuted}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
        />

        <Text style={styles.roleLabel}>Sign in as</Text>
        <View style={styles.roleRow}>
          {ROLES.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[styles.roleButton, role === r.value && styles.roleButtonActive]}
              onPress={() => setRole(r.value)}
            >
              <Text style={[styles.roleButtonText, role === r.value && styles.roleButtonTextActive]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Sign In</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.signUpLink} onPress={() => (navigation as any).navigate('RegisterRole')}>
          <Text style={styles.signUpText}>Don't have an account? </Text>
          <Text style={styles.signUpLinkText}>Sign Up</Text>
        </TouchableOpacity>

        <View style={styles.backendStatus}>
          {supabaseStatus.checking ? (
            <Text style={styles.backendStatusText}>Checking backend…</Text>
          ) : supabaseStatus.configured ? (
            <View style={styles.backendStatusRow}>
              <Ionicons
                name={supabaseStatus.connected ? 'checkmark-circle' : 'warning'}
                size={16}
                color={supabaseStatus.connected ? colors.success : colors.error}
              />
              <Text style={[styles.backendStatusText, { color: supabaseStatus.connected ? colors.success : colors.error }]}>
                Supabase {supabaseStatus.connected ? 'Connected' : 'Not reachable'}
              </Text>
            </View>
          ) : null}
        {supabaseStatus.configured && !supabaseStatus.connected && supabaseStatus.error ? (
          <Text style={[styles.backendStatusText, { color: colors.error, marginTop: 4 }]}>
            {supabaseStatus.error}
          </Text>
        ) : null}
        {!supabaseStatus.configured ? (
            <Text style={styles.backendStatusText}>Backend: Local (demo mode)</Text>
          ) : null}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoWrap: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
  },
  form: { gap: 16 },
  input: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: 14,
    padding: 18,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleLabel: { fontSize: 14, fontWeight: '500', color: colors.textSecondary, marginTop: 4 },
  roleRow: { flexDirection: 'row', gap: 10 },
  roleButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.backgroundAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  roleButtonActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  roleButtonText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  roleButtonTextActive: { color: colors.primary },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  signUpLink: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28 },
  signUpText: { fontSize: 15, color: colors.textMuted },
  signUpLinkText: { fontSize: 15, fontWeight: '600', color: colors.primary },
  backendStatus: { marginTop: 32, alignItems: 'center' },
  backendStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backendStatusText: { fontSize: 12, color: colors.textMuted },
});
