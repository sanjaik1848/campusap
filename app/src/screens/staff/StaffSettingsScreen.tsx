import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../theme/colors';

export default function StaffSettingsScreen() {
  const navigation = useNavigation<any>();
  const { profile, user, signOut, updateProfile } = useAuth();
  const [settingLocation, setSettingLocation] = useState(false);
  const name = profile?.full_name || user?.email || 'Staff';
  const hasOfficeLocation = typeof profile?.office_latitude === 'number' && typeof profile?.office_longitude === 'number';

  const handleSetOfficeLocation = async () => {
    setSettingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Location permission is required to set your office location for students.');
        setSettingLocation(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await updateProfile({
        office_latitude: pos.coords.latitude,
        office_longitude: pos.coords.longitude,
      });
      Alert.alert('Done', 'Office location set. Students can now see it when they view your profile.');
    } catch (e) {
      Alert.alert('Error', (e as Error).message || 'Could not get location.');
    } finally {
      setSettingLocation(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileRow}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={32} color={colors.primary} />
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Office location</Text>
      <TouchableOpacity style={styles.menuItem} onPress={handleSetOfficeLocation} disabled={settingLocation}>
        <Ionicons name="location-outline" size={22} color={colors.textMuted} />
        <View style={styles.menuTextWrap}>
          <Text style={styles.menuText}>{hasOfficeLocation ? 'Update office location' : 'Set office location'}</Text>
          <Text style={styles.menuSubtext}>Only students and admins can see it</Text>
        </View>
        {settingLocation ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />}
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Account</Text>
      <TouchableOpacity style={styles.menuItem}>
        <Ionicons name="lock-closed-outline" size={22} color={colors.textMuted} />
        <Text style={styles.menuText}>Change Password</Text>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.menuItem}
        onPress={() => navigation.navigate('FaceCapture', { returnScreen: 'Settings' })}
      >
        <Ionicons name="scan-outline" size={22} color={colors.textMuted} />
        <Text style={styles.menuText}>{profile?.face_encoding?.length ? 'Update Face Photo' : 'Add Face Photo'}</Text>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.signOutButton} onPress={signOut}>
        <Ionicons name="log-out-outline" size={22} color={colors.error} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 60, paddingBottom: 100 },
  profileRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 32 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: { marginLeft: 16 },
  name: { fontSize: 18, fontWeight: '600', color: colors.text },
  email: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginBottom: 12 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuTextWrap: { flex: 1, marginLeft: 14 },
  menuText: { fontSize: 15, color: colors.text },
  menuSubtext: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    padding: 16,
    marginTop: 32,
    borderWidth: 1,
    borderColor: colors.error + '44',
  },
  signOutText: { fontSize: 16, fontWeight: '600', color: colors.error, marginLeft: 10 },
});
