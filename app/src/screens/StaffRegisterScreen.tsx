import React, { useState, useCallback } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../theme/colors';

const DEPARTMENTS = ['Computer Science', 'Electronics', 'Mechanical', 'Civil', 'ECE', 'EEE'];
const YEARS = ['1', '2', '3', '4'];
const BATCHES = ['2022', '2023', '2024', '2025'];
const SUBJECTS = ['Data Structures', 'Operating Systems', 'DBMS', 'Networks', 'Algorithms', 'Python', 'Java', 'Machine Learning'];

export default function StaffRegisterScreen({ navigation, route }: any) {
  const { signUp } = useAuth();
  const [loading, setLoading] = useState(false);
  const [faceEncoding, setFaceEncoding] = useState<number[] | null>(null);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [form, setForm] = useState({
    fullName: '',
    staffId: '',
    email: '',
    password: '',
    phone: '',
    department: DEPARTMENTS[0],
    designation: '',
    tutorYear: YEARS[0],
    tutorBatch: BATCHES[BATCHES.length - 1],
  });

  const toggleSubject = (s: string) => {
    setSelectedSubjects((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useFocusEffect(
    useCallback(() => {
      const enc = route.params?.faceEncoding;
      if (enc && Array.isArray(enc) && enc.length === 128) setFaceEncoding(enc);
    }, [route.params?.faceEncoding])
  );

  const handleSubmit = async () => {
    if (!form.fullName.trim() || !form.staffId.trim() || !form.email.trim() || !form.password) {
      Alert.alert('Error', 'Please fill required fields');
      return;
    }
    setLoading(true);
    const extra: Record<string, any> = {
      staff_id: form.staffId,
      department: form.department,
      designation: form.designation,
      phone: form.phone || undefined,
    };
    if (faceEncoding && Array.isArray(faceEncoding) && faceEncoding.length === 128) extra.face_encoding = faceEncoding;
    const result = await signUp(form.email, form.password, form.fullName, 'staff', extra);
    setLoading(false);
    if (result.error) Alert.alert('Registration failed', result.error.message);
    else if (result.needsEmailConfirmation) {
      Alert.alert('Confirm your email', 'Please check your email and tap the confirmation link, then sign in.');
    } else Alert.alert('Success', 'Account created.' + (extra.face_encoding ? ' Your face data has been saved.' : ''));
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Staff Registration</Text>

        <TextInput style={styles.input} placeholder="Full Name *" placeholderTextColor={colors.textMuted} value={form.fullName} onChangeText={(v) => update('fullName', v)} />
        <TextInput style={styles.input} placeholder="Staff ID *" placeholderTextColor={colors.textMuted} value={form.staffId} onChangeText={(v) => update('staffId', v)} />
        <TextInput style={styles.input} placeholder="Email *" placeholderTextColor={colors.textMuted} value={form.email} onChangeText={(v) => update('email', v)} keyboardType="email-address" autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Password *" placeholderTextColor={colors.textMuted} value={form.password} onChangeText={(v) => update('password', v)} secureTextEntry />
        <TextInput style={styles.input} placeholder="Phone" placeholderTextColor={colors.textMuted} value={form.phone} onChangeText={(v) => update('phone', v)} keyboardType="phone-pad" />
        <TextInput style={styles.input} placeholder="Designation (e.g. Professor, Assistant Professor)" placeholderTextColor={colors.textMuted} value={form.designation} onChangeText={(v) => update('designation', v)} />

        <Text style={[styles.section, { marginTop: 20 }]}>Tutor Of</Text>
        <Text style={styles.label}>Department</Text>
        <View style={styles.chipRow}>
          {DEPARTMENTS.map((d) => (
            <TouchableOpacity key={d} style={[styles.chip, form.department === d && styles.chipActive]} onPress={() => update('department', d)}>
              <Text style={[styles.chipText, form.department === d && styles.chipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Year</Text>
        <View style={styles.chipRow}>
          {YEARS.map((y) => (
            <TouchableOpacity key={y} style={[styles.chip, form.tutorYear === y && styles.chipActive]} onPress={() => update('tutorYear', y)}>
              <Text style={[styles.chipText, form.tutorYear === y && styles.chipTextActive]}>{y}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Batch</Text>
        <View style={styles.chipRow}>
          {BATCHES.map((b) => (
            <TouchableOpacity key={b} style={[styles.chip, form.tutorBatch === b && styles.chipActive]} onPress={() => update('tutorBatch', b)}>
              <Text style={[styles.chipText, form.tutorBatch === b && styles.chipTextActive]}>{b}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.section}>Assigned Subjects</Text>
        <Text style={styles.label}>Select 2–3 subjects</Text>
        <View style={styles.chipRow}>
          {SUBJECTS.map((s) => (
            <TouchableOpacity key={s} style={[styles.chip, selectedSubjects.includes(s) && styles.chipActive]} onPress={() => toggleSubject(s)}>
              <Text style={[styles.chipText, selectedSubjects.includes(s) && styles.chipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.section}>Face Image (optional but recommended)</Text>
        <TouchableOpacity
          style={[styles.faceCard, faceEncoding && styles.faceCardSuccess]}
          onPress={() => navigation.navigate('FaceCapture', { returnScreen: 'StaffRegister' })}
        >
          <View style={styles.faceIcon}>
            <Ionicons name={faceEncoding ? 'checkmark-circle' : 'scan'} size={40} color={colors.primary} />
          </View>
          <Text style={styles.faceText}>{faceEncoding ? 'Face captured ✓' : 'Capture face image'}</Text>
          <Text style={styles.faceHint}>{faceEncoding ? 'Tap to recapture' : 'Face-api server must be running'}</Text>
        </TouchableOpacity>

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
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 24 },
  section: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginTop: 20, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '500', color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.backgroundAlt, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  chipTextActive: { color: colors.primary },
  input: { backgroundColor: colors.backgroundAlt, borderRadius: 14, padding: 16, fontSize: 16, color: colors.text, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  faceCard: { backgroundColor: colors.primaryMuted, borderRadius: 20, padding: 32, alignItems: 'center', marginBottom: 24, borderWidth: 1, borderColor: colors.primary + '60', borderStyle: 'dashed' },
  faceCardSuccess: { borderStyle: 'solid', borderColor: colors.success },
  faceIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  faceText: { fontSize: 16, fontWeight: '600', color: colors.text },
  faceHint: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  button: { backgroundColor: colors.primary, borderRadius: 14, padding: 18, alignItems: 'center' },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  backLink: { alignItems: 'center', marginTop: 20 },
  backText: { fontSize: 14, color: '#64748b' },
});
