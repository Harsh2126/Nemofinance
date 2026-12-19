import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from './src/context/AuthContext';
import { FinanceProvider } from './src/context/FinanceContext';
import AppNavigator from './src/navigation/AppNavigator';
import UpdateBanner from './src/components/UpdateBanner';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <FinanceProvider>
          <StatusBar style="dark" />
          <AppNavigator />
          <UpdateBanner />
        </FinanceProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
