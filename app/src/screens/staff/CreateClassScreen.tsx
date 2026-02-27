import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../../theme/colors';
import { useClasses } from '../../contexts/ClassesContext';
import { DEPARTMENTS, YEARS, SECTIONS, CLASS_TIMES } from '../../constants/academic';

export default function CreateClassScreen() {
  const navigation = useNavigation();
  const { addClass, classrooms } = useClasses();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [year, setYear] = useState(YEARS[0]);
  const [section, setSection] = useState(SECTIONS[0]);
  const [time, setTime] = useState(CLASS_TIMES[2]); // 09:00 AM default
  const [classroomId, setClassroomId] = useState(classrooms[0]?.id ?? '');

  useEffect(() => {
    if (classrooms.length > 0 && !classroomId) {
      setClassroomId(classrooms[0].id);
    }
  }, [classrooms]);

  const handleCreate = () => {
    if (!name.trim() || !code.trim()) {
      Alert.alert('Error', 'Please enter class name and code');
      return;
    }
    if (!classroomId) {
      Alert.alert('Error', 'No classroom available. Admin must create a classroom first.');
      return;
    }
    addClass({ name: name.trim(), code: code.trim().toUpperCase(), department, year, section, time, classroomId });
    Alert.alert('Success', 'Class created successfully. Students and admin can now see it.', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Class</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Class name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Data Structures"
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={setName}
        />
        <Text style={styles.label}>Classroom *</Text>
        {classrooms.length === 0 ? (
          <View style={styles.noClassrooms}>
            <Text style={styles.noClassroomsText}>No classrooms. Ask admin to create one first.</Text>
          </View>
        ) : (
          <View style={styles.chipRow}>
            {classrooms.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[styles.chip, classroomId === r.id && styles.chipActive]}
                onPress={() => setClassroomId(r.id)}
              >
                <Text style={[styles.chipText, classroomId === r.id && styles.chipTextActive]} numberOfLines={1}>{r.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <Text style={styles.label}>Class code *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. CS301"
          placeholderTextColor={colors.textMuted}
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
        />
        <Text style={styles.label}>Department</Text>
        <View style={styles.chipRow}>
          {DEPARTMENTS.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.chip, department === d && styles.chipActive]}
              onPress={() => setDepartment(d)}
            >
              <Text style={[styles.chipText, department === d && styles.chipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Year</Text>
        <View style={styles.chipRow}>
          {YEARS.map((y) => (
            <TouchableOpacity
              key={y}
              style={[styles.chip, year === y && styles.chipActive]}
              onPress={() => setYear(y)}
            >
              <Text style={[styles.chipText, year === y && styles.chipTextActive]}>{y}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Section</Text>
        <View style={styles.chipRow}>
          {SECTIONS.map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.chip, section === s && styles.chipActive]}
              onPress={() => setSection(s)}
            >
              <Text style={[styles.chipText, section === s && styles.chipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Time</Text>
        <View style={styles.chipRow}>
          {CLASS_TIMES.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.chip, time === t && styles.chipActive]}
              onPress={() => setTime(t)}
            >
              <Text style={[styles.chipText, time === t && styles.chipTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={styles.submitBtn} onPress={handleCreate} activeOpacity={0.8}>
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.submitBtnText}>Create Class</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  headerSpacer: { width: 40 },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8, marginTop: 16 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.backgroundAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '600' },
  noClassrooms: { padding: 16, backgroundColor: colors.backgroundAlt, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  noClassroomsText: { fontSize: 14, color: colors.textMuted },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 18,
    borderRadius: 16,
    gap: 10,
    marginTop: 32,
  },
  submitBtnText: { fontSize: 17, fontWeight: '700', color: '#fff' },
});
