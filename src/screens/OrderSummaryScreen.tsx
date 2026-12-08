import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { OrderItem, OrderUnit, useOrder } from './OrderContext';
import { createOrderPdf } from '../pdf';
import {
  createSupplierIfNotExists,
  fetchSuppliers,
  SupplierItem,
} from '../catalogService';
import { formatQty } from '../utils';
import { colors, s } from '../theme';

const UNITS: OrderUnit[] = ['g', 'kg', 'un', 'lt'];

function EditableOrderRow({ item }: { item: OrderItem }) {
  const { updateItemName, updateItemQuantity, updateItemUnit, removeItem } =
    useOrder();

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(item.name);
  const [draftQty, setDraftQty] = useState(String(item.quantity));
  const [draftUnit, setDraftUnit] = useState<OrderUnit>(item.unit);

  const openEdit = () => {
    setDraftName(item.name);
    setDraftQty(String(item.quantity));
    setDraftUnit(item.unit);
    setEditing(true);
  };

  const saveEdit = () => {
    const parsedQty = Number(draftQty.replace(',', '.'));
    if (!draftName.trim()) {
      return Alert.alert('Falta el nombre', 'El producto no puede quedar vacío.');
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      return Alert.alert('Cantidad inválida', 'Ingresá una cantidad mayor a 0.');
    }

    const nameOk = updateItemName(item.id, draftName);
    if (!nameOk) {
      return Alert.alert(
        'Nombre duplicado',
        'Ya existe otro producto con ese nombre en el pedido.',
      );
    }

    updateItemQuantity(item.id, parsedQty);
    updateItemUnit(item.id, draftUnit);
    setEditing(false);
  };

  const confirmDelete = () => {
    Alert.alert(
      'Eliminar producto',
      `¿Querés quitar "${item.name}" del pedido?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => removeItem(item.id),
        },
      ],
    );
  };

  if (!editing) {
    return (
      <View style={s.row}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text style={s.name}>{item.name}</Text>
          <Text style={s.sub}>{formatQty(item.quantity, item.unit)}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={s.actionBtn} onPress={openEdit}>
            <Text style={s.actionBtnText}>Editar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.actionBtn} onPress={confirmDelete}>
            <Text style={[s.actionBtnText, { color: colors.alert }]}>Borrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.row, { flexDirection: 'column', alignItems: 'stretch' }]}>
      <TextInput
        style={s.input}
        value={draftName}
        onChangeText={setDraftName}
        placeholder="Nombre del producto"
        placeholderTextColor={colors.muted}
      />

      <View
        style={{
          flexDirection: 'row',
          gap: 6,
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <TextInput
          style={[s.input, { flex: 1, marginBottom: 0 }]}
          value={draftQty}
          onChangeText={setDraftQty}
          keyboardType="decimal-pad"
          placeholder="Cantidad"
          placeholderTextColor={colors.muted}
        />

        {UNITS.map(u => {
          const active = draftUnit === u;
          return (
            <TouchableOpacity
              key={u}
              style={[
                s.actionBtn,
                active && {
                  backgroundColor: colors.primary,
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => setDraftUnit(u)}
            >
              <Text style={[s.actionBtnText, active && { color: '#fff' }]}>
                {u}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TouchableOpacity style={[s.btn, { flex: 1 }]} onPress={saveEdit}>
          <Text style={s.btnText}>Guardar cambios</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.actionBtn}
          onPress={() => setEditing(false)}
        >
          <Text style={s.actionBtnText}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function OrderSummaryScreen({
  onBackToAdd,
}: {
  onBackToAdd?: () => void;
}) {
  const { items, saveOrderToHistory } = useOrder();

  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [supplierPickerOpen, setSupplierPickerOpen] = useState(false);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierItem | null>(
    null,
  );

  const [addSupplierModal, setAddSupplierModal] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [savingSupplier, setSavingSupplier] = useState(false);

  const [note, setNote] = useState('');
  const [generating, setGenerating] = useState(false);

  const loadSuppliers = useCallback(async (selectName?: string) => {
    try {
      setLoadingSuppliers(true);
      const list = await fetchSuppliers();
      setSuppliers(list);
      if (selectName) {
        const found = list.find(
          sp => sp.name.toLowerCase() === selectName.toLowerCase(),
        );
        if (found) setSelectedSupplier(found);
      }
    } catch {
      // Si todavía no hay proveedores o falla la lectura, no bloquea el resumen
    } finally {
      setLoadingSuppliers(false);
    }
  }, []);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const filteredSuppliers = suppliers.filter(sp =>
    sp.name.toLowerCase().includes(supplierSearch.trim().toLowerCase()),
  );

  const handleCreateSupplier = async () => {
    const clean = newSupplierName.trim();
    if (!clean) {
      return Alert.alert(
        'Falta el nombre',
        'Ingresá el nombre del proveedor.',
      );
    }
    try {
      setSavingSupplier(true);
      const created = await createSupplierIfNotExists(clean);
      await loadSuppliers(created.name);
      setNewSupplierName('');
      setAddSupplierModal(false);
    } catch (e: any) {
      Alert.alert(
        'No se pudo guardar',
        e?.message || 'Ocurrió un error al guardar el proveedor.',
      );
    } finally {
      setSavingSupplier(false);
    }
  };

  const executeGenerateAndCloseOrder = async () => {
    if (items.length === 0 || generating || !selectedSupplier) return;

    try {
      setGenerating(true);
      console.log('[PDF] inicio');
      const result = await createOrderPdf(items, {
        supplier: selectedSupplier?.name,
        note,
      });
      console.log('[PDF] generado', result);

      await saveOrderToHistory({
        supplier: selectedSupplier?.name,
        note,
        pdfFileName: result.fileName,
        pdfFilePath: result.filePath,
      });
      console.log('[PDF] guardado');

      setSelectedSupplier(null);
      setNote('');

      Alert.alert(
        'Pedido cerrado y guardado',
        `Se generó "${result.fileName}" y el pedido quedó guardado en el historial.`,
      );
    } catch (e: any) {
      Alert.alert(
        'Error al generar PDF',
        e?.message || 'No se pudo generar el archivo PDF.',
      );
    } finally {
      setGenerating(false);
    }
    
  };

  const handleGeneratePdf = () => {
  if (items.length === 0 || generating) return;

  if (!selectedSupplier) {
    Alert.alert(
      'Falta el proveedor',
      'Seleccioná un proveedor para generar el PDF.',
    );
    setSupplierPickerOpen(true);
    return;
  }

  Alert.alert(
    'Confirmar generación de PDF',
    'Si generás el PDF se cierra el pedido y se guarda.',
    [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Generar PDF', onPress: executeGenerateAndCloseOrder },
    ],
  );
};

  return (
    <View style={s.screen}>
      <Text style={s.title}>Resumen del pedido ({items.length})</Text>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        {loadingSuppliers ? (
          <View style={[s.input, { flex: 1, alignItems: 'center' }]}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <TouchableOpacity
            style={[s.input, { flex: 1 }]}
            onPress={() => setSupplierPickerOpen(prev => !prev)}
          >
            <Text
              style={{
                color: selectedSupplier ? colors.ink : colors.muted,
                fontSize: 16,
              }}
            >
              {selectedSupplier
                ? selectedSupplier.name
                : 'Seleccionar proveedor (obligatorio)'}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[s.actionBtn, { marginBottom: 10 }]}
          onPress={() => setAddSupplierModal(true)}
        >
          <Text style={[s.actionBtnText, { color: colors.primary }]}>
            + Nuevo
          </Text>
        </TouchableOpacity>
      </View>

      {supplierPickerOpen && (
        <View
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: 10,
            padding: 10,
            marginBottom: 10,
            maxHeight: 180,
          }}
        >
          <TextInput
            style={[s.input, { marginBottom: 8, padding: 10 }]}
            placeholder="Buscar proveedor..."
            placeholderTextColor={colors.muted}
            value={supplierSearch}
            onChangeText={setSupplierSearch}
          />
          <ScrollView keyboardShouldPersistTaps="handled">
            {filteredSuppliers.length === 0 ? (
              <Text style={s.sub}>No hay proveedores cargados.</Text>
            ) : (
              filteredSuppliers.map(sp => (
                <TouchableOpacity
                  key={sp.id}
                  style={{
                    paddingVertical: 10,
                    paddingHorizontal: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.line,
                  }}
                  onPress={() => {
                    setSelectedSupplier(sp);
                    setSupplierPickerOpen(false);
                    setSupplierSearch('');
                  }}
                >
                  <Text style={s.name}>{sp.name}</Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      )}

      <TextInput
        style={s.input}
        placeholder="Nota para el PDF (opcional)"
        placeholderTextColor={colors.muted}
        value={note}
        onChangeText={setNote}
      />

      <ScrollView style={{ flex: 1, marginBottom: 10 }}>
        {items.length === 0 ? (
          <Text style={s.sub}>Todavía no cargaste productos en el pedido.</Text>
        ) : (
          items.map(item => <EditableOrderRow key={item.id} item={item} />)
        )}
      </ScrollView>

      <View style={{ gap: 8 }}>
        <TouchableOpacity
          style={[s.btn, (items.length === 0 || generating) && s.btnDisabled]}
          disabled={items.length === 0 || generating}
          onPress={handleGeneratePdf}
        >
          <Text style={s.btnText}>
            {generating ? 'Generando PDF...' : 'Generar PDF'}
          </Text>
        </TouchableOpacity>

        {onBackToAdd && (
          <TouchableOpacity style={s.actionBtn} onPress={onBackToAdd}>
            <Text style={s.actionBtnText}>Seguir agregando productos</Text>
          </TouchableOpacity>
        )}
      </View>

      <Modal
        visible={addSupplierModal}
        transparent
        animationType="fade"
        onRequestClose={() => setAddSupplierModal(false)}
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
            }}
          >
            <Text style={[s.title, { fontSize: 20 }]}>Añadir proveedor</Text>
            <TextInput
              style={s.input}
              placeholder="Nombre del proveedor"
              placeholderTextColor={colors.muted}
              value={newSupplierName}
              onChangeText={setNewSupplierName}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={[s.actionBtn, { flex: 1 }]}
                onPress={() => setAddSupplierModal(false)}
                disabled={savingSupplier}
              >
                <Text style={s.actionBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.btn, { flex: 1 }, savingSupplier && s.btnDisabled]}
                onPress={handleCreateSupplier}
                disabled={savingSupplier}
              >
                <Text style={s.btnText}>
                  {savingSupplier ? 'Guardando...' : 'Guardar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}