import React, { useState } from 'react';
import {
  Alert,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { OrderUnit, useOrder } from './OrderContext';
import { s } from '../theme';

const UNITS: OrderUnit[] = ['g', 'kg', 'un', 'lt'];

export default function NewOrderScreen({
  onGoToOrder,
}: {
  onGoToOrder?: () => void;
}) {
  const { items, addItem } = useOrder();
  const [name, setName] = useState('');
  const [rawQty, setRawQty] = useState('');
  const [unit, setUnit] = useState<OrderUnit>('g');

  const handleAdd = () => {
    const cleanName = name.trim();
    const parsedQty = Number(rawQty.replace(',', '.'));

    if (!cleanName) {
      return Alert.alert('Falta el producto', 'Ingresá el nombre del producto.');
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      return Alert.alert('Cantidad inválida', 'Ingresá una cantidad mayor a 0.');
    }

    const result = addItem(cleanName, parsedQty, unit);
    if (!result.added) {
      Alert.alert(
        'Producto ya en el pedido',
        result.message ||
          'este producto ya forma parte de tu pedido, podes modificarlo o eliminarlo',
      );
      return;
    }

    setName('');
    setRawQty('');
  };

  return (
    <View style={s.screen}>
      <Text style={s.title}>Nuevo pedido</Text>

      <TextInput
        style={s.input}
        placeholder="Producto (ej. Azúcar)"
        value={name}
        onChangeText={setName}
      />

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput
          style={[s.input, { flex: 1 }]}
          placeholder="Cantidad (ej. 500)"
          keyboardType="decimal-pad"
          value={rawQty}
          onChangeText={setRawQty}
        />

        {UNITS.map(u => {
          const active = unit === u;
          return (
            <TouchableOpacity
              key={u}
              style={[s.stepBtn, active && s.btn]}
              onPress={() => setUnit(u)}
            >
              <Text style={active ? s.btnText : s.stepBtnText}>{u}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={s.btn} onPress={handleAdd}>
        <Text style={s.btnText}>Añadir al pedido</Text>
      </TouchableOpacity>

      {onGoToOrder && (
        <TouchableOpacity style={s.btn} onPress={onGoToOrder}>
          <Text style={s.btnText}>Ver pedido y generar PDF ({items.length})</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}