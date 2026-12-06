import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { getAuth, signInWithEmailAndPassword } from '@react-native-firebase/auth';
import { colors, s } from '../theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const login = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      return Alert.alert('Completá los datos', 'Ingresá tu email y contraseña.');
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(getAuth(), cleanEmail, password);
    } catch {
      Alert.alert('No pudimos ingresar', 'Revisá el email y la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[s.screen, { justifyContent: 'center' }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={{ alignItems: 'center', marginBottom: 24 }}>
        <View
          style={{
            width: 76,
            height: 76,
            borderRadius: 22,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
            elevation: 4,
            shadowColor: colors.ink,
            shadowOpacity: 0.16,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>
            NK
          </Text>
        </View>
        <Text style={[s.title, { marginBottom: 4, fontSize: 28 }]}>
          GestionarNK
        </Text>
        <Text style={s.sub}>Pedidos rápidos y reportes en PDF</Text>
      </View>

      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 18,
          borderWidth: 1,
          borderColor: colors.line,
          elevation: 2,
        }}
      >
        <Text style={[s.sub, { marginBottom: 6, fontWeight: '600' }]}>
          Correo electrónico
        </Text>
        <TextInput
          style={s.input}
          placeholder="tu@correo.com"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={[s.sub, { marginBottom: 6, fontWeight: '600' }]}>
          Contraseña
        </Text>
        <TextInput
          style={[s.input, { marginBottom: 16 }]}
          placeholder="••••••••"
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={[s.btn, loading && s.btnDisabled]}
          onPress={login}
          disabled={loading}
        >
          <Text style={s.btnText}>
            {loading ? 'Ingresando...' : 'Ingresar'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}