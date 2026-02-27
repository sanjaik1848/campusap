import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/contexts/AuthContext';
import { AttendanceSessionProvider } from './src/contexts/AttendanceSessionContext';
import { ClassesProvider } from './src/contexts/ClassesContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <AttendanceSessionProvider>
            <ClassesProvider>
              <StatusBar style="dark" />
              <AppNavigator />
            </ClassesProvider>
          </AttendanceSessionProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
