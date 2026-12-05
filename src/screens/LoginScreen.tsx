import React, { useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { getAuth, signInWithEmailAndPassword } from '@react-native-firebase/auth';
import { s } from '../theme';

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
    <View style={[s.screen, { justifyContent: 'center' }]}>
      <Text style={s.title}>GestionarNK</Text>
      <TextInput
        style={s.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={s.input}
        placeholder="Contraseña"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <TouchableOpacity
        style={[s.btn, loading && s.btnDisabled]}
        onPress={login}
        disabled={loading}
      >
        <Text style={s.btnText}>{loading ? 'Ingresando...' : 'Ingresar'}</Text>
      </TouchableOpacity>
    </View>
  );
}