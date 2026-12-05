import React, { useEffect, useState } from 'react';
import { SafeAreaView, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { getAuth, onAuthStateChanged, signOut } from '@react-native-firebase/auth';
import { OrderProvider, useOrder } from './src/screens/OrderContext';
import LoginScreen from './src/screens/LoginScreen';
import NewOrderScreen from './src/screens/NewOrderScreen';
import OrderSummaryScreen from './src/screens/OrderSummaryScreen';
import { colors } from './src/theme';

function MainApp() {
  const { items } = useOrder();
  const [tab, setTab] = useState<'order' | 'summary'>('order');

  const tabs = [
    ['order', 'Nuevo pedido'],
    ['summary', `Pedido (${items.length})`],
  ] as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
      <View style={{ flex: 1 }}>
        {tab === 'order' ? (
          <NewOrderScreen onGoToOrder={() => setTab('summary')} />
        ) : (
          <OrderSummaryScreen onBackToAdd={() => setTab('order')} />
        )}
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
            style={{ flex: 1, padding: 16, alignItems: 'center' }}
            onPress={() => setTab(key)}
          >
            <Text
              style={{
                fontWeight: tab === key ? '700' : '400',
                color: tab === key ? colors.primary : colors.muted,
              }}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={{ padding: 16 }} onPress={() => signOut(getAuth())}>
          <Text style={{ color: colors.muted }}>Salir</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(getAuth(), (u: any) => {
      setUser(u);
      setReady(true);
    });
    return unsub;
  }, []);

  if (!ready) return null;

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