import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ClosedOrder, useOrder } from './OrderContext';
import { formatQty } from '../utils';
import { colors, s } from '../theme';

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OrderHistoryScreen() {
  const { history, loadingHistory, refreshHistory } = useOrder();
  const [selectedOrder, setSelectedOrder] = useState<ClosedOrder | null>(null);

  return (
    <View style={s.screen}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <Text style={[s.title, { marginBottom: 0 }]}>Historial de pedidos</Text>
        <TouchableOpacity style={s.actionBtn} onPress={refreshHistory}>
          <Text style={s.actionBtnText}>Actualizar</Text>
        </TouchableOpacity>
      </View>

      {loadingHistory && history.length === 0 ? (
        <View style={{ paddingVertical: 24, alignItems: 'center' }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <ScrollView style={{ flex: 1, marginTop: 8 }}>
          {history.length === 0 ? (
            <View style={s.row}>
              <Text style={s.sub}>
                Todavía no hay pedidos cerrados en el historial.
              </Text>
            </View>
          ) : (
            history.map(order => (
              <TouchableOpacity
                key={order.id}
                style={[
                  s.row,
                  {
                    borderLeftColor: colors.primary,
                    alignItems: 'flex-start',
                  },
                ]}
                onPress={() => setSelectedOrder(order)}
              >
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={s.name}>{formatDateTime(order.createdAt)}</Text>
                  <Text style={s.sub}>
                    {order.supplier ? `Proveedor: ${order.supplier}` : 'Sin proveedor'}
                    {' · '}
                    {order.items.length}{' '}
                    {order.items.length === 1 ? 'producto' : 'productos'}
                  </Text>
                  {order.note ? (
                    <Text style={s.sub} numberOfLines={1}>
                      Nota: {order.note}
                    </Text>
                  ) : null}
                </View>

                <Text
                  style={[
                    s.actionBtnText,
                    { color: colors.primary, alignSelf: 'center' },
                  ]}
                >
                  Ver detalle
                </Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      <Modal
        visible={Boolean(selectedOrder)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedOrder(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(20, 33, 43, 0.45)',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 14,
              padding: 18,
              borderWidth: 1,
              borderColor: colors.line,
              maxHeight: '80%',
            }}
          >
            {selectedOrder && (
              <>
                <Text style={[s.title, { fontSize: 20, marginBottom: 4 }]}>
                  Detalle del pedido
                </Text>
                <Text style={[s.sub, { marginBottom: 10 }]}>
                  Creado: {formatDateTime(selectedOrder.createdAt)}
                </Text>

                {selectedOrder.supplier ? (
                  <Text style={[s.name, { fontSize: 15, marginBottom: 4 }]}>
                    Proveedor: {selectedOrder.supplier}
                  </Text>
                ) : null}

                {selectedOrder.note ? (
                  <Text style={[s.sub, { marginBottom: 10 }]}>
                    Nota: {selectedOrder.note}
                  </Text>
                ) : null}

                {selectedOrder.pdfFileName ? (
                  <Text style={[s.sub, { marginBottom: 10 }]}>
                    PDF: {selectedOrder.pdfFileName}
                  </Text>
                ) : null}

                <ScrollView style={{ marginVertical: 8 }}>
                  {selectedOrder.items.map(it => (
                    <View
                      key={it.id}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        paddingVertical: 8,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.line,
                      }}
                    >
                      <Text style={s.name}>{it.name}</Text>
                      <Text style={s.sub}>
                        {formatQty(it.quantity, it.unit)}
                      </Text>
                    </View>
                  ))}
                </ScrollView>

                <Text
                  style={[
                    s.name,
                    { textAlign: 'right', marginTop: 6, marginBottom: 12 },
                  ]}
                >
                  Total de productos: {selectedOrder.items.length}
                </Text>

                <TouchableOpacity
                  style={s.btn}
                  onPress={() => setSelectedOrder(null)}
                >
                  <Text style={s.btnText}>Cerrar</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}