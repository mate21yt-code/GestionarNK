export type Unit = 'unit' | 'gram' | 'g' | 'kg' | 'un' | 'unid' | 'lt' | 'lts';

export type OrderItem = {
  id: string;
  name: string;
  quantity: number;
  unit: Unit;
};

export const formatQty = (q: number, unit: Unit) => {
  switch (unit) {
    case 'unit':
    case 'un':
    case 'unid':
      return `${q} u.`;
    case 'g':
    case 'lt':
    case 'lts':
    case 'kg':
      return `${q} ${unit}`;
    case 'gram':
    default:
      return q >= 1000
        ? `${(q / 1000).toLocaleString('es-AR', { maximumFractionDigits: 2 })} kg`
        : `${q} g`;
  }
};