import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import StudentTabNavigator from './StudentTabNavigator';
import MarkAttendanceScreen from '../screens/student/MarkAttendanceScreen';
import FaceCaptureScreen from '../screens/FaceCaptureScreen';

export type StudentStackParamList = {
  StudentTabs: undefined;
  MarkAttendance: undefined;
  FaceCapture: { returnScreen: 'Settings' };
};

const Stack = createNativeStackNavigator<StudentStackParamList>();

export default function StudentStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="StudentTabs" component={StudentTabNavigator} />
      <Stack.Screen name="MarkAttendance" component={MarkAttendanceScreen} />
      <Stack.Screen name="FaceCapture" component={FaceCaptureScreen} />
    </Stack.Navigator>
  );
}
