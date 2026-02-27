import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { colors } from '../../theme/colors';
import { useAttendanceSession } from '../../contexts/AttendanceSessionContext';
import { useClasses } from '../../contexts/ClassesContext';
import { fetchPublicIp } from '../../utils/ip';
import { isInsideCustomGeofence, distanceFromPoint } from '../../utils/geofence';
import type { GeoPoint } from '../../utils/geofence';

type StartClassRouteParams = {
  StartClass: { classId: string; className: string; classroomId: string };
};

export default function StartClassScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<StartClassRouteParams, 'StartClass'>>();
  const { classId, className, classroomId } = route.params;
  const { startSession } = useAttendanceSession();
  const { getClassroom } = useClasses();
  const classroom = getClassroom(classroomId);
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [ip, setIp] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const center = classroom ? { latitude: classroom.latitude, longitude: classroom.longitude } : null;
  const radius = classroom?.geofenceRadiusMeters ?? 200;
  const insideGeofence = location && center ? isInsideCustomGeofence(location, center, radius) : false;
  const distance = location && center ? distanceFromPoint(location, center) : null;

  const loadLocationAndIp = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission is required to start class.');
        setLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      const fetchedIp = await fetchPublicIp();
      setIp(fetchedIp);
    } catch (e) {
      setError('Unable to get location or IP. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocationAndIp();
  }, [loadLocationAndIp]);

  const handleStartClass = async () => {
    if (!classroom) {
      Alert.alert('Error', 'Classroom not found.');
      return;
    }
    if (!insideGeofence) {
      Alert.alert(
        'Outside Classroom Geofence',
        'You must be inside the classroom area to start class.',
        [{ text: 'OK' }]
      );
      return;
    }
    if (!ip) {
      Alert.alert('IP Error', 'Could not fetch your IP. Please check network and retry.', [{ text: 'OK' }]);
      return;
    }
    if (ip !== classroom.networkIp) {
      Alert.alert(
        'Wrong Network',
        `You must be on the classroom network (IP: ${classroom.networkIp}). Your IP: ${ip}`,
        [{ text: 'OK' }]
      );
      return;
    }
    setStarting(true);
    startSession(classId, className, classroomId, ip, location);
    await new Promise((r) => setTimeout(r, 400));
    setStarting(false);
    Alert.alert('Class Started', 'Students can now mark attendance. Your IP and location are recorded.', [
      {
        text: 'OK',
        onPress: () => navigation.goBack(),
      },
    ]);
  };

  const canStart = insideGeofence && !!ip && !starting;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Start Class</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.classInfo}>
          <Text style={styles.className}>{className}</Text>
          <Text style={styles.classId}>{classId}</Text>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Getting your location & IP...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorBox}>
            <Ionicons name="warning" size={40} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={loadLocationAndIp}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Staff Live Location */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="location" size={24} color={colors.primary} />
                <Text style={styles.cardTitle}>Staff Live Location</Text>
              </View>
              <View style={styles.cardRow}>
                <Text style={styles.label}>Your coordinates</Text>
                <Text style={styles.value}>
                  {location ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}` : '-'}
                </Text>
              </View>
              <View style={styles.cardRow}>
                <Text style={styles.label}>Distance from classroom</Text>
                <Text style={styles.value}>{distance !== null ? `${distance} m` : '-'}</Text>
              </View>
              <View style={[styles.statusRow, { backgroundColor: insideGeofence ? colors.success + '20' : colors.error + '20' }]}>
                <View style={[styles.statusDot, { backgroundColor: insideGeofence ? colors.success : colors.error }]} />
                <Text style={[styles.statusText, { color: insideGeofence ? colors.success : colors.error }]}>
                  {insideGeofence ? 'Inside classroom geofence' : 'Outside classroom geofence'}
                </Text>
              </View>
              <TouchableOpacity style={styles.refreshBtn} onPress={loadLocationAndIp}>
                <Ionicons name="refresh" size={18} color={colors.primary} />
                <Text style={styles.refreshBtnText}>Refresh location</Text>
              </TouchableOpacity>
            </View>

            {/* Staff Live IP */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="globe-outline" size={24} color={colors.primary} />
                <Text style={styles.cardTitle}>Staff Live IP Address</Text>
              </View>
              <View style={styles.cardRow}>
                <Text style={styles.label}>Your IP (must match classroom: {classroom?.networkIp ?? '-'})</Text>
                <Text style={styles.value}>{ip || '-'}</Text>
              </View>
              <TouchableOpacity style={styles.refreshBtn} onPress={loadLocationAndIp}>
                <Ionicons name="refresh" size={18} color={colors.primary} />
                <Text style={styles.refreshBtnText}>Refresh IP</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, !canStart && styles.submitBtnDisabled]}
              onPress={handleStartClass}
              disabled={!canStart}
              activeOpacity={0.8}
            >
              {starting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="play-circle" size={24} color="#fff" />
                  <Text style={styles.submitBtnText}>Start Class</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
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
  classInfo: { marginBottom: 24 },
  className: { fontSize: 20, fontWeight: '700', color: colors.text },
  classId: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  loadingBox: { alignItems: 'center', paddingVertical: 60 },
  loadingText: { marginTop: 16, fontSize: 15, color: colors.textSecondary },
  errorBox: { alignItems: 'center', paddingVertical: 40 },
  errorText: { marginTop: 12, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  retryBtn: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.primary,
    borderRadius: 12,
  },
  retryBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  cardRow: { marginBottom: 12 },
  label: { fontSize: 13, color: colors.textMuted, marginBottom: 4 },
  value: { fontSize: 15, fontWeight: '600', color: colors.text },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
    gap: 10,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { fontSize: 14, fontWeight: '600', flex: 1 },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 8 },
  refreshBtnText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 18,
    borderRadius: 16,
    gap: 10,
  },
  submitBtnDisabled: { backgroundColor: colors.textMuted, opacity: 0.7 },
  submitBtnText: { fontSize: 17, fontWeight: '700', color: '#fff' },
});
