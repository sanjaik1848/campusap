import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

export default function AdminRegisterScreen({ navigation }: any) {
  const { signUp } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    adminId: '',
    email: '',
    password: '',
    roleLevel: 'admin' as 'super_admin' | 'admin',
  });

  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.fullName.trim() || !form.adminId.trim() || !form.email.trim() || !form.password) {
      Alert.alert('Error', 'Please fill required fields');
      return;
    }
    setLoading(true);
    const result = await signUp(form.email, form.password, form.fullName, 'admin');
    setLoading(false);
    if (result.error) Alert.alert('Error', result.error.message);
    else if (result.needsEmailConfirmation) Alert.alert('Confirm your email', 'Please check your email and tap the confirmation link, then sign in.');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.noteCard}>
          <Ionicons name="warning" size={24} color="#f59e0b" />
          <Text style={styles.noteText}>Admin registration is usually restricted. Existing admins create new admin accounts. This is for demo only.</Text>
        </View>

        <Text style={styles.title}>Admin Registration</Text>

        <TextInput style={styles.input} placeholder="Full Name *" placeholderTextColor="#94a3b8" value={form.fullName} onChangeText={(v) => update('fullName', v)} />
        <TextInput style={styles.input} placeholder="Admin ID *" placeholderTextColor="#94a3b8" value={form.adminId} onChangeText={(v) => update('adminId', v)} />
        <TextInput style={styles.input} placeholder="Email *" placeholderTextColor="#94a3b8" value={form.email} onChangeText={(v) => update('email', v)} keyboardType="email-address" autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Password *" placeholderTextColor="#94a3b8" value={form.password} onChangeText={(v) => update('password', v)} secureTextEntry />

        <Text style={styles.section}>Role Level</Text>
        <View style={styles.roleRow}>
          <TouchableOpacity
            style={[styles.roleBtn, form.roleLevel === 'admin' && styles.roleBtnActive]}
            onPress={() => update('roleLevel', 'admin')}
          >
            <Text style={[styles.roleBtnText, form.roleLevel === 'admin' && styles.roleBtnTextActive]}>Admin</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.roleBtn, form.roleLevel === 'super_admin' && styles.roleBtnActive]}
            onPress={() => update('roleLevel', 'super_admin')}
          >
            <Text style={[styles.roleBtnText, form.roleLevel === 'super_admin' && styles.roleBtnTextActive]}>Super Admin</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 24, paddingTop: 60, paddingBottom: 80 },
  noteCard: {
    flexDirection: 'row',
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#f59e0b44',
    gap: 12,
    alignItems: 'flex-start',
  },
  noteText: { flex: 1, fontSize: 13, color: '#fbbf24' },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 24 },
  section: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 12 },
  input: { backgroundColor: colors.backgroundAlt, borderRadius: 14, padding: 16, fontSize: 16, color: colors.text, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  roleRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  roleBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: colors.backgroundAlt, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  roleBtnActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  roleBtnText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  roleBtnTextActive: { color: '#fff' },
  button: { backgroundColor: colors.primary, borderRadius: 14, padding: 18, alignItems: 'center' },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  backLink: { alignItems: 'center', marginTop: 20 },
  backText: { fontSize: 14, color: '#64748b' },
});
