import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types/auth';

import LoginScreen from '../screens/LoginScreen';
import RegisterRoleScreen from '../screens/RegisterRoleScreen';
import StudentRegisterScreen from '../screens/StudentRegisterScreen';
import FaceCaptureScreen from '../screens/FaceCaptureScreen';
import StaffRegisterScreen from '../screens/StaffRegisterScreen';
import AdminRegisterScreen from '../screens/AdminRegisterScreen';
import StudentStackNavigator from './StudentStackNavigator';
import StaffStackNavigator from './StaffStackNavigator';
import AdminStackNavigator from './AdminStackNavigator';

import { View, ActivityIndicator, StyleSheet } from 'react-native';

export type RootStackParamList = {
  Login: undefined;
  RegisterRole: undefined;
  StudentRegister: undefined;
  StaffRegister: undefined;
  AdminRegister: undefined;
  StudentHome: undefined;
  StaffDashboard: undefined;
  AdminDashboard: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function RoleBasedScreen() {
  const { role } = useAuth();
  switch (role) {
    case 'admin':
      return <AdminStackNavigator />;
    case 'staff':
      return <StaffStackNavigator />;
    case 'student':
    default:
      return <StudentStackNavigator />;
  }
}

export default function AppNavigator() {
  const { session, role, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false as const,
          gestureEnabled: true,
        }}
      >
        {!session ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="RegisterRole" component={RegisterRoleScreen} />
            <Stack.Screen name="StudentRegister" component={StudentRegisterScreen} />
            <Stack.Screen name="FaceCapture" component={FaceCaptureScreen} />
            <Stack.Screen name="StaffRegister" component={StaffRegisterScreen} />
            <Stack.Screen name="AdminRegister" component={AdminRegisterScreen} />
          </>
        ) : (
          <Stack.Screen name="StudentHome" component={RoleBasedScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
});
