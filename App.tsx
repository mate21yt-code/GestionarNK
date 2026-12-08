import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { getAuth, onAuthStateChanged, signOut } from '@react-native-firebase/auth';
import { OrderProvider, useOrder } from './src/screens/OrderContext';
import LoginScreen from './src/screens/LoginScreen';
import NewOrderScreen from './src/screens/NewOrderScreen';
import OrderSummaryScreen from './src/screens/OrderSummaryScreen';
import OrderHistoryScreen from './src/screens/OrderHistoryScreen';
import { colors } from './src/theme';

function MainApp() {
  const { items, history } = useOrder();
  const [tab, setTab] = useState<'order' | 'summary' | 'history'>('order');

  const tabs = [
    ['order', 'Nuevo'],
    ['summary', `Pedido (${items.length})`],
    ['history', `Historial (${history.length})`],
  ] as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
      <View style={{ flex: 1 }}>
        {tab === 'order' && (
          <NewOrderScreen onGoToOrder={() => setTab('summary')} />
        )}
        {tab === 'summary' && (
          <OrderSummaryScreen onBackToAdd={() => setTab('order')} />
        )}
        {tab === 'history' && <OrderHistoryScreen />}
      </View>
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderColor: colors.line,
        }}
      >
        {tabs.map(([key, label]) => (
          <TouchableOpacity
            key={key}
            style={{ flex: 1, padding: 14, alignItems: 'center' }}
            onPress={() => setTab(key)}
          >
            <Text
              style={{
                fontWeight: tab === key ? '700' : '400',
                color: tab === key ? colors.primary : colors.muted,
                fontSize: 13,
              }}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={{ padding: 14, justifyContent: 'center' }}
          onPress={() => signOut(getAuth())}
        >
          <Text style={{ color: colors.muted, fontSize: 13 }}>Salir</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      setReady(true);
    }, 2500);

    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(getAuth(), (u: any) => {
        clearTimeout(fallbackTimer);
        setUser(u);
        setReady(true);
      });
    } catch {
      clearTimeout(fallbackTimer);
      setReady(true);
    }

    return () => {
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  if (!ready) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
        <LoginScreen />
      </SafeAreaView>
    );
  }

  return (
    <OrderProvider>
      <MainApp />
    </OrderProvider>
  );
}