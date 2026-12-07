import sharp from 'sharp';
import QRCode from 'qrcode';
import { PDFDocument } from 'pdf-lib';

export type Box = { x: number; y: number; width: number; height: number };
export type CardLayout = {
  format: 'CIPTEA_V1'; width: number; height: number; printWidthMm: number;
  title: string; issuer: string; background: string; foreground: string;
  photo: Box; qr: Box;
  fields: Array<{ field: string; label: string; x: number; y: number; width: number; fontSize: number }>;
  publicFields: Array<'number'>;
};
const allowed = ['fullName', 'socialName', 'birthDate', 'cpf', 'number', 'issuedAt', 'validUntil'];
export function validateLayout(value: unknown): CardLayout {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Modelo inválido.');
  const o = value as CardLayout;
  if (Object.keys(o).some(key => !['format','width','height','printWidthMm','title','issuer','background','foreground','photo','qr','fields','publicFields'].includes(key))) throw new Error('Campo de modelo não reconhecido.');
  if (o.format !== 'CIPTEA_V1' || !Number.isInteger(o.width) || !Number.isInteger(o.height) || o.width < 600 || o.width > 2400 || o.height < 300 || o.height > 1600 || !Number.isFinite(o.printWidthMm) || o.printWidthMm < 40 || o.printWidthMm > 210) throw new Error('Dimensões de modelo inválidas.');
  if (![o.background, o.foreground].every(c => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))) throw new Error('Cor inválida.');
  if (![o.title, o.issuer].every(s => typeof s === 'string' && s.trim().length > 0 && s.length <= 100)) throw new Error('Identificação do modelo inválida.');
  const validBox = (b: Box) => b && Object.keys(b).every(k => ['x','y','width','height'].includes(k)) && [b.x,b.y,b.width,b.height].every(Number.isFinite) && b.x >= 0 && b.y >= 0 && b.width >= 80 && b.height >= 80 && b.x+b.width <= o.width && b.y+b.height <= o.height;
  if (!validBox(o.photo) || !validBox(o.qr) || o.qr.width !== o.qr.height || o.qr.width < 180) throw new Error('Foto e QR precisam caber no modelo.');
  if (!Array.isArray(o.fields) || !o.fields.length || o.fields.length > 12 || !o.fields.some(f => f.field === 'fullName') || new Set(o.fields.map(f => f.field)).size !== o.fields.length) throw new Error('Campos inválidos.');
  for (const f of o.fields) {
    if (!f || Object.keys(f).some(k => !['field','label','x','y','width','fontSize'].includes(k)) || !allowed.includes(f.field) || typeof f.label !== 'string' || !f.label.trim() || f.label.length > 50 || ![f.x,f.y,f.width,f.fontSize].every(Number.isFinite) || f.x < 0 || f.y < 110 || f.width < 50 || f.fontSize < 12 || f.fontSize > 60 || f.x+f.width > o.width || f.y+f.fontSize*3 > o.height) throw new Error('Posição ou conteúdo de campo inválido.');
  }
  if (!Array.isArray(o.publicFields) || o.publicFields.some(f => f !== 'number') || new Set(o.publicFields).size !== o.publicFields.length) throw new Error('Dados públicos inválidos.');
  if (o.issuer.length * 26 * .7 > o.width - 56 || o.title.length * 30 * .7 > o.width - 56) throw new Error('Cabeçalho não cabe no modelo.');
  const boxes: Box[] = [o.photo, o.qr, { x: 0, y: 0, width: o.width, height: 105 }, ...o.fields.map(f => ({ x: f.x, y: f.y - f.fontSize * .8, width: f.width, height: f.fontSize * 3.1 }))];
  for (let i=0; i<boxes.length; i++) for (let j=i+1; j<boxes.length; j++) {
    const a=boxes[i], b=boxes[j];
    if (a.x < b.x+b.width && a.x+a.width > b.x && a.y < b.y+b.height && a.y+a.height > b.y) throw new Error('Campos, foto, cabeçalho e QR não podem se sobrepor.');
  }
  return o;
}
function xml(value: unknown) { return String(value ?? '').replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!)); }
export function verificationUrl(origin: string, raw: string) {
  const url = new URL(origin);
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/' || (url.protocol !== 'https:' && !(process.env.NODE_ENV === 'test' && url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname)))) throw new Error('Origem HTTPS de verificação inválida.');
  if (!/^[A-Za-z0-9_-]{43}$/.test(raw)) throw new Error('Token de verificação inválido.');
  const result = new URL('/verificar', url); result.hash = raw; return result.toString();
}
export async function renderCard(layoutValue: unknown, fields: Record<string, unknown>, url: string, photoBytes: Buffer, backgroundBytes?: Buffer) {
  const layout = validateLayout(layoutValue);
  const photo = await sharp(photoBytes, { limitInputPixels: 20_000_000 }).rotate().resize(Math.round(layout.photo.width), Math.round(layout.photo.height), { fit: 'contain', background: '#ffffff' }).png().toBuffer();
  const qr = await QRCode.toBuffer(url, { type: 'png', errorCorrectionLevel: 'M', margin: 4, width: Math.round(layout.qr.width) });
  const text: string[] = [];
  for (const f of layout.fields) {
    const value = String(fields[f.field] ?? '');
    const max = Math.floor(f.width / (f.fontSize * 0.62));
    const words = value.split(/\s+/); const lines: string[] = []; let current = '';
    for (const word of words) {
      if (word.length > max) throw new Error('Texto não cabe no modelo aprovado.');
      if ((current + ' ' + word).trim().length > max) { lines.push(current); current = word; } else current = (current + ' ' + word).trim();
    }
    if (current) lines.push(current);
    if (lines.length > 2) throw new Error('Texto não cabe no modelo aprovado.');
    text.push(`<text x="${f.x}" y="${f.y}" font-size="${f.fontSize * .65}">${xml(f.label)}</text>`);
    lines.forEach((line, index) => text.push(`<text x="${f.x}" y="${f.y + f.fontSize * (index + 1.15)}" font-size="${f.fontSize}">${xml(line)}</text>`));
  }
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}"><g fill="${layout.foreground}" font-family="DejaVu Sans,Arial,sans-serif"><text x="28" y="45" font-size="26">${xml(layout.issuer)}</text><text x="28" y="87" font-size="30" font-weight="bold">${xml(layout.title)}</text>${text.join('')}</g></svg>`);
  let canvas = sharp({ create: { width: layout.width, height: layout.height, channels: 4, background: layout.background } });
  if (backgroundBytes) canvas = sharp(await sharp(backgroundBytes, { limitInputPixels: 20_000_000 }).resize(layout.width, layout.height, { fit: 'contain', background: layout.background }).png().toBuffer());
  const png = await canvas.composite([{ input: photo, left: Math.round(layout.photo.x), top: Math.round(layout.photo.y) }, { input: qr, left: Math.round(layout.qr.x), top: Math.round(layout.qr.y) }, { input: svg, left: 0, top: 0 }]).png().toBuffer();
  const document = await PDFDocument.create();
  const image = await document.embedPng(png), width = layout.printWidthMm * 72 / 25.4, height = width * layout.height / layout.width;
  document.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
  // O PDF usa apenas a imagem renderizada: não incorpora laudos, anexos ou dados ocultos.
  return { png, pdf: Buffer.from(await document.save()), qr };
}
