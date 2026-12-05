export type Unit = 'unit' | 'gram' | 'g' | 'kg' | 'un' | 'lt';

export type Product = {
  id: string;
  name: string;
  unit: Unit;
  stock: number;
  min_stock: number;
  step: number;
};

export const formatQty = (q: number, unit: Unit) => {
  switch (unit) {
    case 'unit':
    case 'un':
      return `${q} u.`;
    case 'g':
    case 'lt':
    case 'kg':
      return `${q} ${unit}`;
    case 'gram':
    default:
      return q >= 1000
        ? `${(q / 1000).toLocaleString('es-AR', { maximumFractionDigits: 2 })} kg`
        : `${q} g`;
  }
};

export const isLow = (p: Product) => p.min_stock > 0 && p.stock <= p.min_stock;

export const getStep = (p: Pick<Product, 'step' | 'unit'>) =>
  p.step > 0 ? p.step : p.unit === 'gram' || p.unit === 'g' ? 100 : 1;