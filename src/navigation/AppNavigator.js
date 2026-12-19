import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';

import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import AuthScreen from '../screens/AuthScreen';
import FinancialSetupScreen from '../screens/FinancialSetupScreen';
import DashboardScreen from '../screens/DashboardScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import BudgetScreen from '../screens/BudgetScreen';
import SavingsScreen from '../screens/SavingsScreen';
import ChatScreen from '../screens/ChatScreen';
import ChatHistoryScreen from '../screens/ChatHistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import AdvisorScreen from '../screens/AdvisorScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function TabBar({ state, descriptors, navigation }) {
  const tabs = [
    { name: 'Dashboard', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
    { name: 'Transactions', label: 'Activity', icon: 'swap-horizontal-outline', activeIcon: 'swap-horizontal' },
    { name: 'Chat', label: 'Ask Nemo', icon: 'chatbubble-ellipses-outline', activeIcon: 'chatbubble-ellipses', special: true },
    { name: 'Budget', label: 'Budget', icon: 'wallet-outline', activeIcon: 'wallet' },
    { name: 'Settings', label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
  ];

  return (
    <View style={tabStyles.container}>
      <View style={tabStyles.bar}>
        {tabs.map((tab, index) => {
          const isFocused = state.index === index;
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: state.routes[index].key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) navigation.navigate(state.routes[index].name);
          };

          if (tab.special) {
            return (
              <TouchableOpacity key={tab.name} onPress={onPress} style={tabStyles.specialBtn} activeOpacity={0.88}>
                <LinearGradient colors={[COLORS.primary, '#1BD6C6']} style={tabStyles.specialGradient}>
                  <Ionicons name={isFocused ? tab.activeIcon : tab.icon} size={25} color={COLORS.text} />
                </LinearGradient>
              </TouchableOpacity>
            );
          }

          return (
            <TouchableOpacity key={tab.name} onPress={onPress} style={tabStyles.tab} activeOpacity={0.75}>
              <View style={[tabStyles.iconWrap, isFocused && tabStyles.iconWrapActive]}>
                <Ionicons
                  name={isFocused ? tab.activeIcon : tab.icon}
                  size={21}
                  color={isFocused ? COLORS.primaryDark : COLORS.textMuted}
                />
              </View>
              <Text style={[tabStyles.label, isFocused && tabStyles.labelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Budget" component={BudgetScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { loading } = useAuth();

  if (loading) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, cardStyle: { backgroundColor: COLORS.background } }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="FinancialSetup" component={FinancialSetupScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Savings" component={SavingsScreen} />
        <Stack.Screen name="ChatHistory" component={ChatHistoryScreen} />
        <Stack.Screen name="Advisor" component={AdvisorScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const tabStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 252, 248, 0.96)',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...SHADOWS.card,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    paddingTop: 10,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  iconWrap: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  iconWrapActive: {
    backgroundColor: COLORS.mint,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  labelActive: {
    color: COLORS.primaryDark,
  },
  specialBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
  },
  specialGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.paper,
    ...SHADOWS.soft,
  },
});
