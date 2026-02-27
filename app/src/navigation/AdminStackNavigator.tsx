import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AdminTabNavigator from './AdminTabNavigator';
import CreateClassroomScreen from '../screens/admin/CreateClassroomScreen';
import AdminStudentsScreen from '../screens/admin/AdminStudentsScreen';
import AdminStaffScreen from '../screens/admin/AdminStaffScreen';

export type AdminStackParamList = {
  AdminTabs: undefined;
  CreateClassroom: undefined;
  AdminStudents: undefined;
  AdminStaff: undefined;
};

const Stack = createNativeStackNavigator<AdminStackParamList>();

export default function AdminStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
      }}
    >
      <Stack.Screen name="AdminTabs" component={AdminTabNavigator} />
      <Stack.Screen name="CreateClassroom" component={CreateClassroomScreen} />
      <Stack.Screen name="AdminStudents" component={AdminStudentsScreen} />
      <Stack.Screen name="AdminStaff" component={AdminStaffScreen} />
    </Stack.Navigator>
  );
}
