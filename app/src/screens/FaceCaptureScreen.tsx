import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useAuth } from '../contexts/AuthContext';
import { registerFace } from '../services/faceApi';

type ReturnScreen = 'StudentRegister' | 'StaffRegister' | 'Settings';

export default function FaceCaptureScreen({ route }: any) {
  const navigation = useNavigation<any>();
  const { updateProfile } = useAuth();
  const returnScreen: ReturnScreen = route?.params?.returnScreen ?? 'StudentRegister';
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);

  // Fallback: if onCameraReady never fires (e.g. some web/devices), allow capture after 4s
  useEffect(() => {
    if (!permission?.granted) return;
    const t = setTimeout(() => setCameraReady((r) => r || true), 4000);
    return () => clearTimeout(t);
  }, [permission?.granted]);

  const handleCapture = async () => {
    if (!permission?.granted) {
      Alert.alert('Camera access needed', 'Please allow camera permission to capture your face.');
      return;
    }
    if (!cameraRef.current || !cameraReady) {
      Alert.alert('Camera not ready', 'Wait for the camera preview to appear, then try again.');
      return;
    }
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.8,
      });
      // On web, base64 may be in uri; on native we get base64 when requested
      const base64Data = photo?.base64 ?? (photo?.uri?.startsWith('data:') ? photo.uri.split(',')[1] : undefined) ?? (typeof photo?.uri === 'string' ? photo.uri : undefined);
      if (!base64Data) {
        Alert.alert('Error', 'Could not capture image. Try again or use "Skip for now" to add face later.');
        setCapturing(false);
        return;
      }
      const result = await registerFace(base64Data);
      if (result.success && result.encoding?.length === 128) {
        if (returnScreen === 'Settings') {
          await updateProfile({ face_encoding: result.encoding });
          navigation.goBack();
        } else {
          navigation.navigate(returnScreen, { faceEncoding: result.encoding });
        }
      } else {
        Alert.alert('No face detected', result.message || 'Please ensure your face is clearly visible in the frame.');
      }
    } catch (e: any) {
      const raw = e?.message ?? e?.code ?? 'Face capture failed';
      if (/ERR_CAMERA_NOT_READY|not enough camera data|HAVE_ENOUGH_DATA/i.test(String(raw))) {
        Alert.alert('Camera not ready', 'Wait for the camera preview to load fully, then tap capture again.');
        setCapturing(false);
        return;
      }
      const isNetwork = /network|fetch|failed/i.test(String(raw));
      const isNotFound = /not found|detail/i.test(String(raw)) && raw.length < 80;
      const msg = isNetwork
        ? 'Network request failed. 1) Start face-api: cd face-api && uvicorn app.main:app --reload --host 0.0.0.0  2) On a physical device, add FACE_API_URL=http://YOUR_IP:8000 in .env (use your computer\'s LAN IP).'
        : isNotFound
          ? 'Face API not reachable. Start the face-api server (port 8000) and check FACE_API_URL in .env on device.'
          : String(raw);
      Alert.alert('Error', msg);
    } finally {
      setCapturing(false);
    }
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Capture Face</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.placeholder}>
          <Ionicons name="camera-outline" size={64} color={colors.textMuted} />
          <Text style={styles.placeholderText}>Camera permission required</Text>
          <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
            <Text style={styles.permBtnText}>Allow camera</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Capture Face</Text>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.cameraWrap}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="front"
          onCameraReady={() => setCameraReady(true)}
        />
        {!cameraReady && (
          <View style={styles.cameraLoading}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.cameraLoadingText}>Opening camera…</Text>
          </View>
        )}
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.faceFrame} />
          <Text style={styles.hint}>Position your face in the frame</Text>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.captureBtn, (capturing || !cameraReady) && styles.captureBtnDisabled]}
        onPress={handleCapture}
        disabled={capturing || !cameraReady}
        activeOpacity={0.7}
        hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
      >
        {capturing ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Ionicons name="camera" size={28} color="#fff" />
            <Text style={styles.captureBtnText}>{cameraReady ? 'Tap to capture' : 'Waiting for camera…'}</Text>
          </>
        )}
      </TouchableOpacity>

      {(returnScreen === 'StudentRegister' || returnScreen === 'StaffRegister') && (
        <TouchableOpacity
          style={styles.skipBtn}
          onPress={() => navigation.navigate(returnScreen, { faceEncoding: null, skippedFace: true })}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={styles.skipBtnText}>Skip for now (add face later in Settings)</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 16,
    backgroundColor: colors.surface,
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  headerSpacer: { width: 40 },
  placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  placeholderText: { marginTop: 16, fontSize: 16, color: colors.textMuted, textAlign: 'center' },
  permBtn: { marginTop: 24, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: colors.primary, borderRadius: 12 },
  permBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  cameraWrap: { flex: 1, position: 'relative' },
  camera: { flex: 1, width: '100%', height: '100%' },
  cameraLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraLoadingText: { marginTop: 12, fontSize: 14, color: '#fff' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  faceFrame: {
    width: 220,
    height: 280,
    borderRadius: 110,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  hint: { marginTop: 20, fontSize: 16, color: '#fff', textShadowColor: '#000', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    margin: 24,
    paddingVertical: 18,
    borderRadius: 16,
    gap: 12,
  },
  captureBtnDisabled: { opacity: 0.7 },
  captureBtnText: { fontSize: 18, fontWeight: '700', color: '#fff' },
  skipBtn: { alignSelf: 'center', paddingVertical: 16, paddingHorizontal: 20, marginBottom: 24 },
  skipBtnText: { fontSize: 14, color: 'rgba(255,255,255,0.9)', textDecorationLine: 'underline' },
});
