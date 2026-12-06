import {
  collection,
  getDocs,
  getFirestore,
  addDoc,
  serverTimestamp,
  orderBy,
  query,
} from '@react-native-firebase/firestore';
import { OrderUnit } from './screens/OrderContext';

export interface CatalogProduct {
  id: string;
  name: string;
  defaultUnit?: OrderUnit;
}

export interface SupplierItem {
  id: string;
  name: string;
}

const normalize = (value: string) =>
  value.trim().replace(/\s+/g, ' ').toLowerCase();

export async function fetchProducts(): Promise<CatalogProduct[]> {
  const db = getFirestore();
  const q = query(collection(db, 'products'), orderBy('name', 'asc'));
  const snap = await getDocs(q);

  return snap.docs.map(doc => {
    const data = doc.data() || {};
    return {
      id: doc.id,
      name: String(data.name || '').trim(),
      defaultUnit: data.defaultUnit as OrderUnit | undefined,
    };
  }).filter(p => p.name.length > 0);
}

export async function createProductIfNotExists(
  rawName: string,
  defaultUnit: OrderUnit = 'un',
): Promise<CatalogProduct> {
  const cleanName = rawName.trim().replace(/\s+/g, ' ');
  if (!cleanName) {
    throw new Error('El nombre del producto no puede estar vacío.');
  }

  const existing = await fetchProducts();
  const match = existing.find(p => normalize(p.name) === normalize(cleanName));
  if (match) {
    return match;
  }

  const db = getFirestore();
  const ref = await addDoc(collection(db, 'products'), {
    name: cleanName,
    defaultUnit,
    created_at: serverTimestamp(),
  });

  return {
    id: ref.id,
    name: cleanName,
    defaultUnit,
  };
}

export async function fetchSuppliers(): Promise<SupplierItem[]> {
  const db = getFirestore();
  const q = query(collection(db, 'suppliers'), orderBy('name', 'asc'));
  const snap = await getDocs(q);

  return snap.docs.map(doc => {
    const data = doc.data() || {};
    return {
      id: doc.id,
      name: String(data.name || '').trim(),
    };
  }).filter(s => s.name.length > 0);
}

export async function createSupplierIfNotExists(
  rawName: string,
): Promise<SupplierItem> {
  const cleanName = rawName.trim().replace(/\s+/g, ' ');
  if (!cleanName) {
    throw new Error('El nombre del proveedor no puede estar vacío.');
  }

  const existing = await fetchSuppliers();
  const match = existing.find(s => normalize(s.name) === normalize(cleanName));
  if (match) {
    return match;
  }

  const db = getFirestore();
  const ref = await addDoc(collection(db, 'suppliers'), {
    name: cleanName,
    created_at: serverTimestamp(),
  });

  return {
    id: ref.id,
    name: cleanName,
  };
}