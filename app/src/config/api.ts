/**
 * Face API base URL for face verification.
 * - Set FACE_API_URL in .env to your computer's LAN IP (e.g. http://192.168.1.5:8000) for physical device.
 * - iOS Simulator: localhost:8000
 * - Android emulator: 10.0.2.2:8000
 * - Web: uses same hostname as the page so opening app at http://YOUR_IP:8081 uses http://YOUR_IP:8000
 */
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const envUrl = Constants.expoConfig?.extra?.faceApiUrl ?? '';

function getFaceApiBaseUrl(): string {
  let url: string;
  if (envUrl) {
    url = envUrl;
  } else if (typeof globalThis !== 'undefined' && (globalThis as any).window?.location?.hostname) {
    const host = (globalThis as any).window.location.hostname;
    url = `http://${host}:8000`;
  } else if (__DEV__ && Platform.OS === 'ios') {
    url = 'http://localhost:8000';
  } else if (__DEV__ && Platform.OS === 'android') {
    url = 'http://10.0.2.2:8000';
  } else {
    url = 'http://localhost:8000';
  }
  return url.replace(/\/+$/, ''); // no trailing slash
}

export const FACE_API_BASE_URL = getFaceApiBaseUrl();
