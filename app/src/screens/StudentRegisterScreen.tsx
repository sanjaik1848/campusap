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
const COURSES = ['B.Tech CSE', 'B.Tech ECE', 'B.Tech Mech', 'B.Tech Civil', 'B.Tech EEE', 'B.Tech IT', 'B.E. CSE', 'M.Tech CSE'];
const YEARS = ['1', '2', '3', '4'];
const SECTIONS = ['A', 'B', 'C', 'D'];
const BATCHES = ['2022', '2023', '2024', '2025'];

export default function StudentRegisterScreen({ navigation, route }: any) {
  const { signUp } = useAuth();
  const [loading, setLoading] = useState(false);
  const [faceEncoding, setFaceEncoding] = useState<number[] | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    studentId: '',
    email: '',
    password: '',
    phone: '',
    dob: '',
    department: DEPARTMENTS[0],
    course: COURSES[0],
    year: YEARS[0],
    section: SECTIONS[0],
    batch: BATCHES[BATCHES.length - 1],
  });

  const update = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  // When returning from FaceCapture, params are passed; sync on every focus so we don't lose encoding
  useFocusEffect(
    useCallback(() => {
      const enc = route.params?.faceEncoding;
      if (enc && Array.isArray(enc) && enc.length === 128) setFaceEncoding(enc);
      // when skippedFace: true we don't overwrite existing encoding
    }, [route.params?.faceEncoding, route.params?.skippedFace])
  );

  const handleSubmit = async () => {
    if (!form.fullName.trim() || !form.studentId.trim() || !form.email.trim() || !form.password) {
      Alert.alert('Error', 'Please fill required fields');
      return;
    }
    const hasFace = faceEncoding && Array.isArray(faceEncoding) && faceEncoding.length === 128;
    setLoading(true);
    const result = await signUp(form.email, form.password, form.fullName, 'student', {
      student_id: form.studentId,
      department: form.department,
      course: form.course,
      year: form.year,
      section: form.section,
      phone: form.phone || undefined,
      dob: form.dob || undefined,
      ...(hasFace ? { face_encoding: faceEncoding } : {}),
    });
    setLoading(false);
    if (result.error) {
      Alert.alert('Registration failed', result.error.message);
    } else if (result.needsEmailConfirmation) {
      Alert.alert(
        'Confirm your email',
        'Your account was created. Please check your email and tap the confirmation link, then sign in with the same email and password.'
      );
    } else {
      Alert.alert('Success', hasFace ? 'Account created. Your face data has been saved for attendance verification.' : 'Account created. You can add your face later in Settings for attendance verification.');
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Student Registration</Text>

        <Text style={styles.section}>Personal Details</Text>
        <TextInput style={styles.input} placeholder="Full Name *" placeholderTextColor={colors.textMuted} value={form.fullName} onChangeText={(v) => update('fullName', v)} />
        <TextInput style={styles.input} placeholder="Student ID / Roll Number *" placeholderTextColor={colors.textMuted} value={form.studentId} onChangeText={(v) => update('studentId', v)} />
        <TextInput style={styles.input} placeholder="Email *" placeholderTextColor={colors.textMuted} value={form.email} onChangeText={(v) => update('email', v)} keyboardType="email-address" autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Password *" placeholderTextColor={colors.textMuted} value={form.password} onChangeText={(v) => update('password', v)} secureTextEntry />
        <TextInput style={styles.input} placeholder="Phone" placeholderTextColor={colors.textMuted} value={form.phone} onChangeText={(v) => update('phone', v)} keyboardType="phone-pad" />
        <TextInput style={styles.input} placeholder="Date of Birth (YYYY-MM-DD)" placeholderTextColor={colors.textMuted} value={form.dob} onChangeText={(v) => update('dob', v)} />

        <Text style={[styles.section, { marginTop: 20 }]}>Academic Details</Text>
        <Text style={styles.label}>Department</Text>
        <View style={styles.chipRow}>
          {DEPARTMENTS.map((d) => (
            <TouchableOpacity key={d} style={[styles.chip, form.department === d && styles.chipActive]} onPress={() => update('department', d)}>
              <Text style={[styles.chipText, form.department === d && styles.chipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Degree / Course</Text>
        <View style={styles.chipRow}>
          {COURSES.map((c) => (
            <TouchableOpacity key={c} style={[styles.chip, form.course === c && styles.chipActive]} onPress={() => update('course', c)}>
              <Text style={[styles.chipText, form.course === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Year</Text>
        <View style={styles.chipRow}>
          {YEARS.map((y) => (
            <TouchableOpacity key={y} style={[styles.chip, form.year === y && styles.chipActive]} onPress={() => update('year', y)}>
              <Text style={[styles.chipText, form.year === y && styles.chipTextActive]}>{y}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Section</Text>
        <View style={styles.chipRow}>
          {SECTIONS.map((s) => (
            <TouchableOpacity key={s} style={[styles.chip, form.section === s && styles.chipActive]} onPress={() => update('section', s)}>
              <Text style={[styles.chipText, form.section === s && styles.chipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Batch (Admission Year)</Text>
        <View style={styles.chipRow}>
          {BATCHES.map((b) => (
            <TouchableOpacity key={b} style={[styles.chip, form.batch === b && styles.chipActive]} onPress={() => update('batch', b)}>
              <Text style={[styles.chipText, form.batch === b && styles.chipTextActive]}>{b}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.section, { marginTop: 20 }]}>Biometric Setup</Text>
        <TouchableOpacity
          style={[styles.faceCard, faceEncoding && styles.faceCardSuccess]}
          onPress={() => navigation.navigate('FaceCapture', { returnScreen: 'StudentRegister' })}
        >
          <View style={styles.faceIcon}>
            <Ionicons name={faceEncoding ? 'checkmark-circle' : 'scan'} size={40} color={colors.primary} />
          </View>
          <Text style={styles.faceText}>{faceEncoding ? 'Face captured ✓' : 'Capture face image (optional – add in Settings later)'}</Text>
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
  section: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 12 },
  input: { backgroundColor: colors.backgroundAlt, borderRadius: 14, padding: 16, fontSize: 16, color: colors.text, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  label: { fontSize: 13, fontWeight: '500', color: colors.textSecondary, marginBottom: 8, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.backgroundAlt, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  chipTextActive: { color: colors.primary },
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
