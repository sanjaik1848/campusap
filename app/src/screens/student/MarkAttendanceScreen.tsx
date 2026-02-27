import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../../theme/colors';
import { useAttendanceSession } from '../../contexts/AttendanceSessionContext';
import { useClasses } from '../../contexts/ClassesContext';
import { useAuth } from '../../contexts/AuthContext';
import { fetchPublicIp } from '../../utils/ip';
import { isInsideCustomGeofence, distanceFromPoint } from '../../utils/geofence';
import { verifyFace } from '../../services/faceApi';
import type { GeoPoint } from '../../utils/geofence';

function sameClass(
  cls: { department?: string; year?: string; section?: string },
  profile: { department?: string; year?: string; section?: string } | null
): boolean {
  if (!profile) return false;
  const n = (s: string | undefined) => (s ?? '').toString().trim().toLowerCase();
  return (
    n(cls.department) === n(profile.department) &&
    n(cls.year) === n(profile.year) &&
    n(cls.section) === n(profile.section)
  );
}

export default function MarkAttendanceScreen() {
  const navigation = useNavigation();
  const { session } = useAttendanceSession();
  const { recordAttendance, getClassroom, getClass } = useClasses();
  const { user, profile } = useAuth();
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [ip, setIp] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeClass = session ? getClass(session.classId) : undefined;
  const sessionForMe =
    session &&
    (!activeClass || (!profile?.department && !profile?.year && !profile?.section) || sameClass(activeClass, profile))
      ? session
      : null;

  const classroom = sessionForMe ? getClassroom(sessionForMe.classroomId) : null;
  const center = classroom ? { latitude: classroom.latitude, longitude: classroom.longitude } : null;
  const radius = classroom?.geofenceRadiusMeters ?? 200;
  const insideGeofence = location && center ? isInsideCustomGeofence(location, center, radius) : false;
  const distance = location && center ? distanceFromPoint(location, center) : null;
  const expectedIp = classroom?.networkIp ?? sessionForMe?.staffIp ?? '';
  const ipMatches = !!sessionForMe && !!ip && (ip === expectedIp || ip === sessionForMe.staffIp);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [faceVerified, setFaceVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const cameraRef = useRef<any>(null);

  const loadLocationAndIp = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission is required to mark attendance.');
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

  const handleMarkAttendance = async () => {
    if (!insideGeofence) {
      Alert.alert(
        'Outside Classroom Geofence',
        'You must be inside the classroom area to mark attendance.',
        [{ text: 'OK' }]
      );
      return;
    }
    if (!sessionForMe) {
      if (session && activeClass && profile) {
        Alert.alert(
          'Different batch',
          `The active class is for ${activeClass.department} Year ${activeClass.year} Sec ${activeClass.section}. Your batch: ${profile.department ?? '—'} Year ${profile.year ?? '—'} Sec ${profile.section ?? '—'}.`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'No Active Class',
          'Staff has not started a class for your batch yet. Please wait for your class to begin.',
          [{ text: 'OK' }]
        );
      }
      return;
    }
    if (!ipMatches) {
      Alert.alert(
        'IP Mismatch',
        'Your IP must match the classroom network. Connect to the same WiFi as the classroom.',
        [{ text: 'OK' }]
      );
      return;
    }
    if (profile?.face_encoding && profile.face_encoding.length > 0 && !faceVerified) {
      Alert.alert(
        'Face Verification Required',
        'Please capture and verify your face before marking attendance.',
        [{ text: 'OK' }]
      );
      return;
    }
    setSubmitting(true);
    const studentName = profile?.full_name || user?.email?.split('@')[0] || 'Student';
    const studentEmail = user?.email || '';
    const studentId = profile?.student_id || user?.id || '';
    recordAttendance({
      classId: sessionForMe.classId,
      className: sessionForMe.className,
      studentId,
      studentName,
      studentEmail,
      department: profile?.department ?? 'N/A',
      year: profile?.year ?? 'N/A',
      section: profile?.section ?? 'N/A',
      timestamp: new Date().toISOString(),
      latitude: location?.latitude,
      longitude: location?.longitude,
    });
    await new Promise((r) => setTimeout(r, 400));
    setSubmitting(false);
    Alert.alert('Success', 'Attendance marked successfully!', [
      {
        text: 'OK',
        onPress: () => navigation.goBack(),
      },
    ]);
  };

  const hasFaceEncoding = !!(profile?.face_encoding && profile.face_encoding.length > 0);
  const faceCheckPassed = !hasFaceEncoding || faceVerified;
  const canSubmit = insideGeofence && ipMatches && !!sessionForMe && faceCheckPassed && !submitting;

  const handleCaptureAndVerify = async () => {
    if (!profile?.face_encoding || profile.face_encoding.length === 0) {
      Alert.alert('No Face on File', 'You have not registered a face. Please complete registration with face capture.');
      return;
    }
    if (!cameraRef.current || !cameraReady) return;
    setVerifying(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.8 });
      const base64Data = photo?.base64 ?? (photo?.uri?.startsWith('data:') ? photo.uri.split(',')[1] : undefined) ?? (typeof photo?.uri === 'string' ? photo.uri : undefined);
      if (!base64Data) {
        Alert.alert('Error', 'Could not capture image. Wait for the camera to be ready and try again.');
        setVerifying(false);
        return;
      }
      const result = await verifyFace(profile.face_encoding, base64Data);
      if (result.verified) {
        setFaceVerified(true);
      } else {
        Alert.alert('Verification Failed', result.message || 'Face did not match. Please try again.');
      }
    } catch (e: any) {
      const msg = e?.message || 'Face verification failed. Make sure the face-api server is running.';
      Alert.alert('Error', msg);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mark Attendance</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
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
            {/* Live Location Card */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="location" size={24} color={colors.primary} />
                <Text style={styles.cardTitle}>Live Location</Text>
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

            {/* Face verification – live camera */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="camera" size={24} color={colors.primary} />
                <Text style={styles.cardTitle}>Face Verification</Text>
              </View>
              {!cameraPermission?.granted ? (
                <View style={styles.cameraPlaceholder}>
                  <Ionicons name="camera-outline" size={48} color={colors.textMuted} />
                  <Text style={styles.cameraPlaceholderText}>
                    Camera access is needed for face verification
                  </Text>
                  <TouchableOpacity
                    style={styles.cameraPermissionBtn}
                    onPress={requestCameraPermission}
                  >
                    <Text style={styles.cameraPermissionBtnText}>Allow camera</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.cameraWrap}>
                  <CameraView
                    ref={cameraRef}
                    style={styles.camera}
                    facing="front"
                    onCameraReady={() => setCameraReady(true)}
                  />
                  {!cameraReady && (
                    <View style={styles.cameraLoading}>
                      <ActivityIndicator size="large" color={colors.primary} />
                      <Text style={styles.cameraLoadingText}>Opening camera…</Text>
                    </View>
                  )}
                  <View style={styles.cameraOverlay}>
                    <View style={styles.faceFrame} />
                    <Text style={styles.faceFrameHint}>Position your face in the frame</Text>
                  </View>
                  {cameraReady && hasFaceEncoding && (
                    <TouchableOpacity
                      style={[styles.verifyBtn, faceVerified && styles.verifyBtnSuccess]}
                      onPress={handleCaptureAndVerify}
                      disabled={verifying}
                    >
                      {verifying ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : faceVerified ? (
                        <>
                          <Ionicons name="checkmark-circle" size={20} color="#fff" />
                          <Text style={styles.verifyBtnText}>Verified</Text>
                        </>
                      ) : (
                        <>
                          <Ionicons name="scan" size={20} color="#fff" />
                          <Text style={styles.verifyBtnText}>Capture & Verify</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                  {cameraReady && !hasFaceEncoding && (
                    <View style={styles.noFaceNote}>
                      <Text style={styles.noFaceNoteText}>No face on file – attendance allowed without verification</Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Live IP Card */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="globe-outline" size={24} color={colors.primary} />
                <Text style={styles.cardTitle}>Live IP Address</Text>
              </View>
              <View style={styles.cardRow}>
                <Text style={styles.label}>Your IP</Text>
                <Text style={styles.value}>{ip || '-'}</Text>
              </View>
              {sessionForMe && (
                <>
                  <View style={styles.cardRow}>
                    <Text style={styles.label}>Classroom network IP (must match)</Text>
                    <Text style={styles.value}>{expectedIp || sessionForMe.staffIp || '-'}</Text>
                  </View>
                  <View style={[styles.statusRow, { backgroundColor: ipMatches ? colors.success + '20' : colors.error + '20' }]}>
                    <View style={[styles.statusDot, { backgroundColor: ipMatches ? colors.success : colors.error }]} />
                    <Text style={[styles.statusText, { color: ipMatches ? colors.success : colors.error }]}>
                      {ipMatches ? 'IP addresses match (same network)' : 'IP addresses do not match'}
                    </Text>
                  </View>
                </>
              )}
              {session && !sessionForMe && activeClass && profile && (
                <View style={[styles.statusRow, { backgroundColor: colors.warning + '20' }]}>
                  <Ionicons name="information-circle" size={20} color={colors.warning} />
                  <Text style={[styles.statusText, { color: colors.warning }]}>
                    Active class is for {activeClass.department} Year {activeClass.year} Sec {activeClass.section}. Not your batch.
                  </Text>
                </View>
              )}
              {!session && (
                <View style={[styles.statusRow, { backgroundColor: colors.warning + '20' }]}>
                  <Ionicons name="information-circle" size={20} color={colors.warning} />
                  <Text style={[styles.statusText, { color: colors.warning }]}>
                    No active class. Staff must start your class first.
                  </Text>
                </View>
              )}
              <TouchableOpacity style={styles.refreshBtn} onPress={loadLocationAndIp}>
                <Ionicons name="refresh" size={18} color={colors.primary} />
                <Text style={styles.refreshBtnText}>Refresh IP</Text>
              </TouchableOpacity>
            </View>

            {/* Geofence Info */}
            {classroom && (
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>Classroom: {classroom.name}</Text>
                <Text style={styles.infoText}>
                  Center: {classroom.latitude.toFixed(4)}, {classroom.longitude.toFixed(4)}
                </Text>
                <Text style={styles.infoText}>Geofence radius: {classroom.geofenceRadiusMeters} m</Text>
              </View>
            )}

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, !canSubmit && styles.submitBtnDisabled]}
              onPress={handleMarkAttendance}
              disabled={!canSubmit}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={24} color="#fff" />
                  <Text style={styles.submitBtnText}>Mark Attendance</Text>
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
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: { marginTop: 16, fontSize: 15, color: colors.textSecondary },
  errorBox: {
    alignItems: 'center',
    paddingVertical: 40,
  },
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
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 8,
  },
  refreshBtnText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  cameraPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 16,
  },
  cameraPlaceholderText: {
    marginTop: 12,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cameraPermissionBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.primary,
    borderRadius: 12,
  },
  cameraPermissionBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  cameraWrap: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
    position: 'relative',
  },
  camera: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  cameraLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraLoadingText: { marginTop: 12, fontSize: 14, color: '#fff' },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  faceFrame: {
    width: 200,
    height: 260,
    borderRadius: 100,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.7)',
  },
  faceFrameHint: {
    marginTop: 16,
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  verifyBtn: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  verifyBtnSuccess: { backgroundColor: colors.success },
  verifyBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  noFaceNote: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  noFaceNoteText: { fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  infoCard: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoTitle: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 },
  infoText: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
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
