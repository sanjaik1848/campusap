import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import StaffTabNavigator from './StaffTabNavigator';
import StartClassScreen from '../screens/staff/StartClassScreen';
import CreateClassScreen from '../screens/staff/CreateClassScreen';
import ClassDetailScreen from '../screens/staff/ClassDetailScreen';
import FaceCaptureScreen from '../screens/FaceCaptureScreen';

export type StaffStackParamList = {
  StaffTabs: undefined;
  StartClass: { classId: string; className: string; classroomId: string };
  CreateClass: undefined;
  ClassDetail: { classId: string; className: string };
  FaceCapture: { returnScreen: 'Settings' };
};

const Stack = createNativeStackNavigator<StaffStackParamList>();

export default function StaffStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="StaffTabs" component={StaffTabNavigator} />
      <Stack.Screen name="StartClass" component={StartClassScreen} />
      <Stack.Screen name="CreateClass" component={CreateClassScreen} />
      <Stack.Screen name="ClassDetail" component={ClassDetailScreen} />
      <Stack.Screen name="FaceCapture" component={FaceCaptureScreen} />
    </Stack.Navigator>
  );
}
