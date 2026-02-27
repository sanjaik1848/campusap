import React, { useState } from 'react';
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
import { GEOFENCE_RADIUS_OPTIONS } from '../../constants/academic';

export default function CreateClassroomScreen() {
  const navigation = useNavigation();
  const { addClassroom } = useClasses();
  const [name, setName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [geofenceRadius, setGeofenceRadius] = useState(GEOFENCE_RADIUS_OPTIONS[2]); // 150m default
  const [networkIp, setNetworkIp] = useState('');

  const handleCreate = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter classroom name');
      return;
    }
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      Alert.alert('Error', 'Please enter a valid latitude (-90 to 90)');
      return;
    }
    if (isNaN(lng) || lng < -180 || lng > 180) {
      Alert.alert('Error', 'Please enter a valid longitude (-180 to 180)');
      return;
    }
    if (!networkIp.trim()) {
      Alert.alert('Error', 'Please enter the network IP for this classroom');
      return;
    }
    addClassroom({
      name: name.trim(),
      latitude: lat,
      longitude: lng,
      geofenceRadiusMeters: geofenceRadius,
      networkIp: networkIp.trim(),
    });
    Alert.alert('Success', 'Classroom created. Staff can now create classes in it.', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Classroom</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Classroom name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Block A - Room 101"
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Geofencing - Latitude *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 12.9716"
          placeholderTextColor={colors.textMuted}
          value={latitude}
          onChangeText={setLatitude}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Geofencing - Longitude *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 77.5946"
          placeholderTextColor={colors.textMuted}
          value={longitude}
          onChangeText={setLongitude}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Geofence radius (meters)</Text>
        <View style={styles.chipRow}>
          {GEOFENCE_RADIUS_OPTIONS.map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.chip, geofenceRadius === r && styles.chipActive]}
              onPress={() => setGeofenceRadius(r)}
            >
              <Text style={[styles.chipText, geofenceRadius === r && styles.chipTextActive]}>{r}m</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Network IP *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 192.168.1.1 or public IP"
          placeholderTextColor={colors.textMuted}
          value={networkIp}
          onChangeText={setNetworkIp}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text style={styles.hint}>Students must be on this network to mark attendance in this classroom.</Text>

        <TouchableOpacity style={styles.submitBtn} onPress={handleCreate} activeOpacity={0.8}>
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.submitBtnText}>Create Classroom</Text>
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
  hint: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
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
