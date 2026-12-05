import React, { createContext, useContext, useState } from 'react';
import { Unit } from '../utils';

export type OrderUnit = Extract<Unit, 'g' | 'kg' | 'un' | 'lt'>;

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit: OrderUnit;
}

interface AddResult {
  added: boolean;
  message?: string;
}

interface OrderContextValue {
  items: OrderItem[];
  addItem: (name: string, quantity: number, unit: OrderUnit) => AddResult;
  updateItemQuantity: (id: string, quantity: number) => void;
  updateItemUnit: (id: string, unit: OrderUnit) => void;
  removeItem: (id: string) => void;
  clearOrder: () => void;
}

const OrderContext = createContext<OrderContextValue | undefined>(undefined);

const normalizeName = (value: string) =>
  value.trim().replace(/\s+/g, ' ').toLowerCase();

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<OrderItem[]>([]);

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

  return (
    <OrderContext.Provider
      value={{
        items,
        addItem,
        updateItemQuantity,
        updateItemUnit,
        removeItem,
        clearOrder,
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