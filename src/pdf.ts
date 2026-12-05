import * as RNHTMLtoPDFModule from 'react-native-html-to-pdf';
import Share from 'react-native-share';
import { formatQty, Unit } from './utils';

const RNHTMLtoPDF = (RNHTMLtoPDFModule as any).default ?? RNHTMLtoPDFModule;

type Item = { name: string; unit: Unit; quantity: number };

const esc = (t: string) =>
  t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

export async function createOrderPdf(items: Item[]) {
  const now = new Date();
  const rows = items
    .map(
      i =>
        `<tr><td>${esc(i.name)}</td><td class="r">${formatQty(i.quantity, i.unit)}</td></tr>`,
    )
    .join('');

  const html = `
    <html>
      <body style="font-family: Helvetica, Arial; padding: 24px; color: #14212B">
        <h1 style="margin-bottom: 4px">Pedido — GestionarNK</h1>
        <p style="color: #5F6F7A; margin-top: 0">${now.toLocaleDateString('es-AR')}</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 16px">
          <tr style="background: #EEF2F4">
            <th align="left">Producto</th>
            <th align="right">Cantidad</th>
          </tr>
          ${rows}
        </table>
        <style>
          td { padding: 10px 6px; border-bottom: 1px solid #D5DDE2 }
          .r { text-align: right }
        </style>
      </body>
    </html>`;

  const file = await RNHTMLtoPDF.convert({
    html,
    fileName: `pedido-${now.toISOString().slice(0, 10)}-${now.getTime()}`,
    directory: 'Documents',
  });

  if (!file?.filePath) {
    throw new Error('No se pudo generar la ruta del archivo PDF');
  }

  const shareUrl = file.filePath.startsWith('file://')
    ? file.filePath
    : `file://${file.filePath}`;

  try {
    await Share.open({ url: shareUrl, type: 'application/pdf' });
  } catch (e: any) {
    const msg = String(e?.message || '');
    if (!msg.includes('User did not share') && !msg.includes('dismiss')) {
      throw e;
    }
  }
}