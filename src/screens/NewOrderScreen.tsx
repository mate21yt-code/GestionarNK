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
import { OrderUnit, useOrder } from './OrderContext';
import {
  CatalogProduct,
  createProductIfNotExists,
  fetchProducts,
} from '../catalogService';
import { colors, s } from '../theme';

const UNITS: OrderUnit[] = ['g', 'kg', 'un', 'lt'];

export default function NewOrderScreen({
  onGoToOrder,
}: {
  onGoToOrder?: () => void;
}) {
  const { items, addItem } = useOrder();

  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(
    null,
  );

  const [rawQty, setRawQty] = useState('');
  const [unit, setUnit] = useState<OrderUnit>('un');

  // Modal para añadir un producto nuevo al catálogo en Firestore
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductUnit, setNewProductUnit] = useState<OrderUnit>('un');
  const [savingProduct, setSavingProduct] = useState(false);

  const loadCatalog = useCallback(async (selectName?: string) => {
    try {
      setLoadingProducts(true);
      const list = await fetchProducts();
      setProducts(list);
      if (selectName) {
        const found = list.find(
          p => p.name.toLowerCase() === selectName.toLowerCase(),
        );
        if (found) {
          setSelectedProduct(found);
          if (found.defaultUnit) setUnit(found.defaultUnit);
        }
      }
    } catch (e: any) {
      Alert.alert(
        'Error al cargar productos',
        e?.message || 'No se pudo leer la lista de productos de Firestore.',
      );
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchText.trim().toLowerCase()),
  );

  const handleSelectProduct = (prod: CatalogProduct) => {
    setSelectedProduct(prod);
    if (prod.defaultUnit) {
      setUnit(prod.defaultUnit);
    }
    setDropdownOpen(false);
    setSearchText('');
  };

  const handleAddToOrder = () => {
    const prodName = selectedProduct?.name?.trim();
    const parsedQty = Number(rawQty.replace(',', '.'));

    if (!prodName) {
      return Alert.alert(
        'Seleccioná un producto',
        'Elegí un producto de la lista o añadilo con "+ Añadir producto".',
      );
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      return Alert.alert(
        'Cantidad inválida',
        'Ingresá una cantidad mayor a 0.',
      );
    }

    const result = addItem(prodName, parsedQty, unit);
    if (!result.added) {
      Alert.alert(
        'Producto ya cargado en el pedido',
        result.message ||
          'Este producto ya está en el pedido. Podés ir a modificarlo o eliminarlo.',
        onGoToOrder
          ? [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Ir a modificar', onPress: onGoToOrder },
            ]
          : [{ text: 'OK' }],
      );
      return;
    }

    setSelectedProduct(null);
    setRawQty('');
  };

  const handleCreateCatalogProduct = async () => {
    const clean = newProductName.trim();
    if (!clean) {
      return Alert.alert(
        'Falta el nombre',
        'Escribí el nombre del producto para guardarlo.',
      );
    }

    try {
      setSavingProduct(true);
      const created = await createProductIfNotExists(clean, newProductUnit);
      await loadCatalog(created.name);
      setNewProductName('');
      setAddModalVisible(false);
      Alert.alert(
        'Producto guardado',
        `"${created.name}" ya está disponible en la lista.`,
      );
    } catch (e: any) {
      Alert.alert(
        'No se pudo guardar',
        e?.message || 'Ocurrió un error al guardar el producto.',
      );
    } finally {
      setSavingProduct(false);
    }
  };

  return (
    <View style={s.screen}>
      <Text style={s.title}>Nuevo pedido</Text>

      <Text style={s.sub}>Producto</Text>
      {loadingProducts ? (
        <View style={[s.row, { justifyContent: 'center', marginTop: 6 }]}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <TouchableOpacity
          style={[s.input, { marginTop: 6 }]}
          onPress={() => setDropdownOpen(prev => !prev)}
        >
          <Text
            style={{
              color: selectedProduct ? colors.ink : colors.muted,
              fontSize: 16,
            }}
          >
            {selectedProduct
              ? selectedProduct.name
              : 'Seleccioná un producto de la lista...'}
          </Text>
        </TouchableOpacity>
      )}

      {dropdownOpen && (
        <View
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: 10,
            padding: 10,
            marginBottom: 10,
            maxHeight: 220,
          }}
        >
          <TextInput
            style={[s.input, { marginBottom: 8, padding: 10 }]}
            placeholder="Buscar producto (ej. Tang, Paulina...)"
            placeholderTextColor={colors.muted}
            value={searchText}
            onChangeText={setSearchText}
          />
          <ScrollView keyboardShouldPersistTaps="handled">
            {filteredProducts.length === 0 ? (
              <Text style={s.sub}>No hay productos que coincidan.</Text>
            ) : (
              filteredProducts.map(prod => (
                <TouchableOpacity
                  key={prod.id}
                  style={{
                    paddingVertical: 10,
                    paddingHorizontal: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.line,
                  }}
                  onPress={() => handleSelectProduct(prod)}
                >
                  <Text style={s.name}>{prod.name}</Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      )}

      <Text style={s.sub}>Cantidad y unidad</Text>
      <View
        style={{
          flexDirection: 'row',
          gap: 6,
          alignItems: 'center',
          marginTop: 6,
          marginBottom: 12,
        }}
      >
        <TextInput
          style={[s.input, { flex: 1, marginBottom: 0 }]}
          placeholder="Cantidad (ej. 10)"
          placeholderTextColor={colors.muted}
          keyboardType="decimal-pad"
          value={rawQty}
          onChangeText={setRawQty}
        />

        {UNITS.map(u => {
          const active = unit === u;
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
              onPress={() => setUnit(u)}
            >
              <Text style={[s.actionBtnText, active && { color: '#fff' }]}>
                {u}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ gap: 8 }}>
        <TouchableOpacity style={s.btn} onPress={handleAddToOrder}>
          <Text style={s.btnText}>Añadir al pedido</Text>
        </TouchableOpacity>

        {onGoToOrder && (
          <TouchableOpacity style={s.actionBtn} onPress={onGoToOrder}>
            <Text style={s.actionBtnText}>
              Ver pedido y generar PDF ({items.length})
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[s.actionBtn, { marginTop: 4 }]}
          onPress={() => setAddModalVisible(true)}
        >
          <Text style={[s.actionBtnText, { color: colors.primary }]}>
            + Añadir producto
          </Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={addModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddModalVisible(false)}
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
            <Text style={[s.title, { fontSize: 20 }]}>
              Añadir producto al catálogo
            </Text>
            <Text style={[s.sub, { marginBottom: 10 }]}>
              Quedará guardado para seleccionarlo en próximos pedidos.
            </Text>

            <TextInput
              style={s.input}
              placeholder="Ej. Queso rallado La Paulina"
              placeholderTextColor={colors.muted}
              value={newProductName}
              onChangeText={setNewProductName}
            />

            <Text style={[s.sub, { marginBottom: 6 }]}>Unidad habitual</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 14 }}>
              {UNITS.map(u => {
                const active = newProductUnit === u;
                return (
                  <TouchableOpacity
                    key={u}
                    style={[
                      s.actionBtn,
                      { flex: 1 },
                      active && {
                        backgroundColor: colors.primary,
                        borderColor: colors.primary,
                      },
                    ]}
                    onPress={() => setNewProductUnit(u)}
                  >
                    <Text
                      style={[s.actionBtnText, active && { color: '#fff' }]}
                    >
                      {u}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={[s.actionBtn, { flex: 1 }]}
                onPress={() => setAddModalVisible(false)}
                disabled={savingProduct}
              >
                <Text style={s.actionBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  s.btn,
                  { flex: 1 },
                  savingProduct && s.btnDisabled,
                ]}
                onPress={handleCreateCatalogProduct}
                disabled={savingProduct}
              >
                <Text style={s.btnText}>
                  {savingProduct ? 'Guardando...' : 'Guardar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}