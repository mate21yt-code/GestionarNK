import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { OrderItem, useOrder } from './OrderContext';
import { createOrderPdf } from '../pdf';
import { s } from '../theme';
import { formatQty } from '../utils';

function OrderRow({
  item,
  onUpdateQty,
  onRemove,
}: {
  item: OrderItem;
  onUpdateQty: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
}) {
  const [draftQty, setDraftQty] = useState(String(item.quantity));

  useEffect(() => {
    setDraftQty(String(item.quantity));
  }, [item.quantity]);

  const commitQty = () => {
    const parsed = Number(draftQty.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setDraftQty(String(item.quantity));
      return Alert.alert('Cantidad inválida', 'La cantidad debe ser mayor a 0.');
    }
    onUpdateQty(item.id, parsed);
  };

  return (
    <View style={s.row}>
      <View style={{ flex: 1 }}>
        <Text style={s.name}>{item.name}</Text>
        <Text style={s.sub}>Actual: {formatQty(item.quantity, item.unit)}</Text>
      </View>

      <TextInput
        style={[s.input, { width: 80, marginBottom: 0 }]}
        keyboardType="decimal-pad"
        value={draftQty}
        onChangeText={setDraftQty}
        onBlur={commitQty}
        onSubmitEditing={commitQty}
      />

      <TouchableOpacity
        style={[s.stepBtn, { marginLeft: 6 }]}
        onPress={commitQty}
      >
        <Text style={s.stepBtnText}>✓</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[s.stepBtn, { marginLeft: 6 }]}
        onPress={() => onRemove(item.id)}
      >
        <Text style={s.stepBtnText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function OrderSummaryScreen({
  onBackToAdd,
}: {
  onBackToAdd?: () => void;
}) {
  const { items, updateItemQuantity, removeItem, clearOrder } = useOrder();
  const [generating, setGenerating] = useState(false);

  const handleGeneratePdf = async () => {
    if (!items.length) {
      return Alert.alert('Pedido vacío', 'Agregá al menos un producto para generar el PDF.');
    }

    setGenerating(true);
    try {
      await createOrderPdf(
        items.map(({ name, quantity, unit }) => ({
          name,
          quantity,
          unit,
        })),
      );
      clearOrder();
    } catch (e: any) {
      Alert.alert('Error al generar el PDF', e?.message || 'No se pudo generar el PDF.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <View style={s.screen}>
      <Text style={s.title}>Detalle del pedido</Text>

      <FlatList
        data={items}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <Text style={s.sub}>No hay productos cargados en este pedido.</Text>
        }
        renderItem={({ item }) => (
          <OrderRow
            item={item}
            onUpdateQty={updateItemQuantity}
            onRemove={removeItem}
          />
        )}
      />

      {onBackToAdd && (
        <TouchableOpacity style={s.btn} onPress={onBackToAdd}>
          <Text style={s.btnText}>+ Añadir más productos</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[s.btn, (generating || !items.length) && s.btnDisabled]}
        onPress={handleGeneratePdf}
        disabled={generating || !items.length}
      >
        <Text style={s.btnText}>
          {generating ? 'Generando PDF...' : `Generar PDF (${items.length})`}
        </Text>
      </TouchableOpacity>
    </View>
  );
}