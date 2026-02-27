import React, { Fragment } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

import StaffAppointmentNotifier from '../components/StaffAppointmentNotifier';
import StaffHomeScreen from '../screens/staff/StaffHomeScreen';
import StaffClassesScreen from '../screens/staff/StaffClassesScreen';
import StaffStudentsScreen from '../screens/staff/StaffStudentsScreen';
import StaffAlertsScreen from '../screens/staff/StaffAlertsScreen';
import StaffSettingsScreen from '../screens/staff/StaffSettingsScreen';

export type StaffTabParamList = {
  Home: undefined;
  Classes: undefined;
  Students: undefined;
  Alerts: undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<StaffTabParamList>();

export default function StaffTabNavigator() {
  return (
    <Fragment>
      <StaffAppointmentNotifier />
      <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.tabBar, borderTopColor: colors.tabBarBorder, borderTopWidth: 1, elevation: 0 },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
      }}
    >
      <Tab.Screen name="Home" component={StaffHomeScreen} options={{ tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} /> }} />
      <Tab.Screen name="Classes" component={StaffClassesScreen} options={{ tabBarIcon: ({ color, size }) => <Ionicons name="school" size={size} color={color} /> }} />
      <Tab.Screen name="Students" component={StaffStudentsScreen} options={{ tabBarIcon: ({ color, size }) => <Ionicons name="people" size={size} color={color} /> }} />
      <Tab.Screen name="Alerts" component={StaffAlertsScreen} options={{ tabBarIcon: ({ color, size }) => <Ionicons name="alert-circle" size={size} color={color} /> }} />
      <Tab.Screen name="Settings" component={StaffSettingsScreen} options={{ tabBarIcon: ({ color, size }) => <Ionicons name="settings" size={size} color={color} /> }} />
    </Tab.Navigator>
    </Fragment>
  );
}
