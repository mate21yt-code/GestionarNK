import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  addDoc,
  collection,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
} from '@react-native-firebase/firestore';
import { Unit } from '../utils';

export type OrderUnit = Extract<Unit, 'g' | 'kg' | 'un' | 'lt'>;

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit: OrderUnit;
}

export interface ClosedOrder {
  id: string;
  createdAt: string; // ISO string legible y ordenable
  supplier?: string;
  note?: string;
  pdfFileName?: string;
  pdfFilePath?: string;
  items: OrderItem[];
}

interface AddResult {
  added: boolean;
  message?: string;
}

interface SaveClosedOrderInput {
  supplier?: string;
  note?: string;
  pdfFileName?: string;
  pdfFilePath?: string;
}

interface OrderContextValue {
  items: OrderItem[];
  history: ClosedOrder[];
  loadingHistory: boolean;
  addItem: (name: string, quantity: number, unit: OrderUnit) => AddResult;
  updateItemName: (id: string, name: string) => boolean;
  updateItemQuantity: (id: string, quantity: number) => void;
  updateItemUnit: (id: string, unit: OrderUnit) => void;
  removeItem: (id: string) => void;
  clearOrder: () => void;
  saveOrderToHistory: (meta?: SaveClosedOrderInput) => Promise<ClosedOrder>;
  refreshHistory: () => Promise<void>;
}

const OrderContext = createContext<OrderContextValue | undefined>(undefined);

const normalizeName = (value: string) =>
  value.trim().replace(/\s+/g, ' ').toLowerCase();

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [history, setHistory] = useState<ClosedOrder[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(true);

  const refreshHistory = useCallback(async () => {
    try {
      setLoadingHistory(true);
      const db = getFirestore();
      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);

      const loaded: ClosedOrder[] = snap.docs.map(doc => {
        const data = doc.data() || {};
        const rawDate = data.createdAt?.toDate
          ? data.createdAt.toDate().toISOString()
          : data.createdAt || data.created_at?.toDate?.()?.toISOString() || new Date().toISOString();

        return {
          id: doc.id,
          createdAt: String(rawDate),
          supplier: data.supplier ? String(data.supplier) : undefined,
          note: data.note ? String(data.note) : undefined,
          pdfFileName: data.pdfFileName ? String(data.pdfFileName) : undefined,
          pdfFilePath: data.pdfFilePath ? String(data.pdfFilePath) : undefined,
          items: Array.isArray(data.items) ? data.items : [],
        };
      });

      setHistory(loaded);
    } catch {
      // Mantiene el historial local si falla la lectura remota
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  const addItem = (name: string, quantity: number, unit: OrderUnit): AddResult => {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const targetKey = normalizeName(cleanName);

    const exists = items.some(item => normalizeName(item.name) === targetKey);
    if (exists) {
      return {
        added: false,
        message: 'este producto ya forma parte de tu pedido, podes modificarlo o eliminarlo',
      };
    }

    const newItem: OrderItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      quantity,
      unit,
    };

    setItems(prev => [...prev, newItem]);
    return { added: true };
  };

  const updateItemName = (id: string, name: string): boolean => {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    if (!cleanName) return false;

    const targetKey = normalizeName(cleanName);
    const duplicateOther = items.some(
      item => item.id !== id && normalizeName(item.name) === targetKey,
    );
    if (duplicateOther) return false;

    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, name: cleanName } : item)),
    );
    return true;
  };

  const updateItemQuantity = (id: string, quantity: number) => {
    if (!Number.isFinite(quantity) || quantity <= 0) return;
    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, quantity } : item)),
    );
  };

  const updateItemUnit = (id: string, unit: OrderUnit) => {
    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, unit } : item)),
    );
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const clearOrder = () => {
    setItems([]);
  };

  const saveOrderToHistory = async (
    meta: SaveClosedOrderInput = {},
  ): Promise<ClosedOrder> => {
    const nowIso = new Date().toISOString();
    const snapshotItems = items.map(i => ({ ...i }));
    const cleanSupplier = meta.supplier?.trim() || undefined;
    const cleanNote = meta.note?.trim() || undefined;

    let docId = `local-${Date.now()}`;

    try {
      const db = getFirestore();
      const ref = await addDoc(collection(db, 'orders'), {
        createdAt: serverTimestamp(),
        created_at: serverTimestamp(),
        supplier: cleanSupplier ?? null,
        note: cleanNote ?? null,
        pdfFileName: meta.pdfFileName ?? null,
        pdfFilePath: meta.pdfFilePath ?? null,
        items: snapshotItems,
      });
      docId = ref.id;
    } catch {
      // Si no hay conexión o falla Firestore, igualmente queda en el historial de la sesión
    }

    const closed: ClosedOrder = {
      id: docId,
      createdAt: nowIso,
      supplier: cleanSupplier,
      note: cleanNote,
      pdfFileName: meta.pdfFileName,
      pdfFilePath: meta.pdfFilePath,
      items: snapshotItems,
    };

    setHistory(prev => [closed, ...prev]);
    setItems([]);
    return closed;
  };

  return (
    <OrderContext.Provider
      value={{
        items,
        history,
        loadingHistory,
        addItem,
        updateItemName,
        updateItemQuantity,
        updateItemUnit,
        removeItem,
        clearOrder,
        saveOrderToHistory,
        refreshHistory,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrder() {
  const ctx = useContext(OrderContext);
  if (!ctx) {
    throw new Error('useOrder debe usarse dentro de OrderProvider');
  }
  return ctx;
}