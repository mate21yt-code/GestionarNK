import * as RNHTMLtoPDFModule from 'react-native-html-to-pdf';
import { formatQty, Unit } from './utils';

const resolvePdfConverter = (): ((opts: any) => Promise<any>) => {
  const mod: any = RNHTMLtoPDFModule as any;
  if (typeof mod?.convert === 'function') {
    return mod.convert.bind(mod);
  }
  if (typeof mod?.default?.convert === 'function') {
    return mod.default.convert.bind(mod.default);
  }
  if (typeof mod?.generate === 'function') {
    return mod.generate.bind(mod);
  }
  if (typeof mod?.default?.generate === 'function') {
    return mod.default.generate.bind(mod.default);
  }
  throw new Error(
    'No se encontró la función convert en react-native-html-to-pdf. Revisá la instalación o recompilá la app.',
  );
};

type Item = { name: string; unit: Unit; quantity: number };

export interface OrderPdfOptions {
  supplier?: string;
  note?: string;
}

export interface GeneratedPdfResult {
  filePath: string;
  fileName: string;
}

const esc = (t: string) =>
  t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

export async function createOrderPdf(
  items: Item[],
  options: OrderPdfOptions = {},
): Promise<GeneratedPdfResult> {
  const convertPdf = resolvePdfConverter();
  const now = new Date();
  const supplier = options.supplier?.trim();
  const note = options.note?.trim();

  const rows = items
    .map(
      i =>
        `<tr><td>${esc(i.name)}</td><td class="r">${formatQty(i.quantity, i.unit)}</td></tr>`,
    )
    .join('');

  const supplierHtml = supplier
    ? `<p style="margin: 4px 0; color: #14212B"><strong>Proveedor:</strong> ${esc(supplier)}</p>`
    : '';

  const noteHtml = note
    ? `<div style="margin-top: 16px; padding: 12px; background: #EEF2F4; border-radius: 6px; color: #14212B"><strong>Nota:</strong> ${esc(note)}</div>`
    : '';

  const html = `
    <html>
      <body style="font-family: Helvetica, Arial; padding: 24px; color: #14212B">
        <div style="border-bottom: 2px solid #0F6E56; padding-bottom: 10px; margin-bottom: 14px">
          <h1 style="margin: 0 0 4px 0; color: #0F6E56">Pedido — GestionarNK</h1>
          <p style="color: #5F6F7A; margin: 0">Fecha: ${now.toLocaleDateString('es-AR')}</p>
        </div>
        ${supplierHtml}
        <table style="width: 100%; border-collapse: collapse; font-size: 16px; margin-top: 12px">
          <tr style="background: #EEF2F4">
            <th align="left" style="padding: 10px 6px">Producto</th>
            <th align="right" style="padding: 10px 6px">Cantidad</th>
          </tr>
          ${rows}
        </table>
        <p style="margin-top: 14px; font-weight: bold; text-align: right; color: #14212B">
          Total de productos: ${items.length}
        </p>
        ${noteHtml}
        <style>
          td { padding: 10px 6px; border-bottom: 1px solid #D5DDE2 }
          .r { text-align: right }
        </style>
      </body>
    </html>`;

  const fileName = `pedido-${now.toISOString().slice(0, 10)}-${now.getTime()}`;

  const file = await convertPdf({
    html,
    fileName,
    directory: 'Documents',
  });

  if (!file?.filePath) {
    throw new Error('No se pudo generar la ruta del archivo PDF');
  }

  return {
    filePath: file.filePath,
    fileName: `${fileName}.pdf`,
  };
}