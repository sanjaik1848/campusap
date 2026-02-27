/**
 * When the current user is a student and the app is open, send their live location
 * to the backend periodically so staff can see it in class detail.
 */
import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { useAuth } from '../contexts/AuthContext';
import { upsertLiveLocation } from '../services/studentsBackend';
import { hasSupabase } from '../lib/supabase';

const INTERVAL_MS = 30 * 1000; // every 30 seconds
const INITIAL_DELAY_MS = 3000;  // start after 3s so app is ready

export function useLiveLocationSharing(): { sharing: boolean; error: string | null } {
  const { user, profile } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!hasSupabase || !user?.email) return;
    if (profile?.role === 'staff' || profile?.role === 'admin') return;
    const email = user.email.trim().toLowerCase();
    if (!email) return;

    let cancelled = false;

    const sendLocation = async () => {
      if (cancelled) return;
      try {
        let { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          const { status: requested } = await Location.requestForegroundPermissionsAsync();
          status = requested;
        }
        if (status !== 'granted') {
          setError('Location permission needed to share live location');
          return;
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled) return;
        const ok = await upsertLiveLocation(email, pos.coords.latitude, pos.coords.longitude);
        if (ok) setError(null);
        setSharing(ok);
      } catch (e) {
        if (!cancelled) setError((e as Error).message || 'Location error');
      }
    };

    const start = () => {
      sendLocation();
      intervalRef.current = setInterval(sendLocation, INTERVAL_MS);
    };

    const timeoutId = setTimeout(start, INITIAL_DELAY_MS);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setSharing(false);
    };
  }, [user?.email, profile?.role]);

  return { sharing, error };
}
