// QPay Merchant API v2 клиент
// Sandbox: https://merchant-sandbox.qpay.mn/v2 (тест эрх: TEST_MERCHANT / 123456, TEST_INVOICE)
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

const BASE_URL = Deno.env.get('QPAY_BASE_URL') ?? 'https://merchant-sandbox.qpay.mn/v2';
const CLIENT_ID = Deno.env.get('QPAY_CLIENT_ID') ?? 'TEST_MERCHANT';
const CLIENT_SECRET = Deno.env.get('QPAY_CLIENT_SECRET') ?? '123456';
const INVOICE_CODE = Deno.env.get('QPAY_INVOICE_CODE') ?? 'TEST_INVOICE';

// 'sandbox' = жинхэнэ QPay sandbox руу хандана
// 'mock'    = QPay-гүйгээр урсгалыг бүхэлд нь турших (sandbox эрх ажиллахгүй үед)
// 'botxon'  = Botxon gateway-ээр БОДИТ QPay төлбөр (мөнгө таны дансанд орно)
export const QPAY_MODE = (Deno.env.get('QPAY_MODE') ?? 'sandbox').trim() as 'sandbox' | 'mock' | 'botxon';

// Botxon gateway (https://botxon.chat/gateway/docs). Түлхүүрүүд зөвхөн Supabase secrets-д.
const BOTXON_URL = 'https://botxon.chat/api/gateway/v1';
const BOTXON_API_KEY = Deno.env.get('BOTXON_API_KEY') ?? '';
const BOTXON_WEBHOOK_SECRET = Deno.env.get('BOTXON_WEBHOOK_SECRET') ?? '';

async function botxonFetch(path: string, init: RequestInit = {}) {
  if (!BOTXON_API_KEY) throw new Error('BOTXON_API_KEY secret тохируулаагүй байна');
  const res = await fetch(`${BOTXON_URL}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${BOTXON_API_KEY}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Botxon ${path} алдаа: ${res.status} ${text}`);
  return JSON.parse(text);
}

// Webhook-ийн X-Botxon-Signature: sha256=<HMAC-SHA256(raw body, whsec_...)> гарын үсгийг шалгана
export async function verifyBotxonSignature(rawBody: string, header: string | null): Promise<boolean> {
  if (!header || !BOTXON_WEBHOOK_SECRET) return false;
  const given = header.replace(/^sha256=/, '').trim();
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(BOTXON_WEBHOOK_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody)));
  const hex = [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
  const b64 = btoa(String.fromCharCode(...sig));
  const same = (a: string, b: string) => {
    if (a.length !== b.length) return false;
    let diff = 0; // тогтмол хугацаат харьцуулалт
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  };
  return same(given.toLowerCase(), hex) || same(given, b64);
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;

  const res = await fetch(`${BASE_URL}/auth/token`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(`${CLIENT_ID}:${CLIENT_SECRET}`) },
  });
  if (!res.ok) throw new Error(`QPay token алдаа: ${res.status} ${await res.text()}`);
  const data = await res.json();
  // expires_in нь секунд эсвэл unix timestamp байж болно — аюулгүйн үүднээс 30 минут гэж үзнэ
  cachedToken = { value: data.access_token, expiresAt: Date.now() + 30 * 60_000 };
  return data.access_token;
}

async function qpayFetch(path: string, body: unknown) {
  const token = await getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`QPay ${path} алдаа: ${res.status} ${text}`);
  return JSON.parse(text);
}

export interface QPayInvoice {
  invoice_id: string;
  qr_text: string;
  qr_image: string | null;
  qPay_shortUrl: string | null;
  urls: Array<{ name: string; description: string; logo: string; link: string }>;
}

export async function createInvoice(params: {
  senderInvoiceNo: string;
  amount: number;
  description: string;
  callbackUrl: string;
  orderRef?: string;
}): Promise<QPayInvoice> {
  if (QPAY_MODE === 'botxon') {
    const inv = await botxonFetch('/invoices', {
      method: 'POST',
      body: JSON.stringify({ amount: Math.round(params.amount), description: params.description, orderRef: params.orderRef ?? params.senderInvoiceNo }),
    });
    const img: string | null = inv.qrImage ?? null;
    return {
      invoice_id: String(inv.id),
      qr_text: inv.qrText,
      // QPay шиг цэвэр base64 хэлбэрт оруулна (data URL эсвэл http холбоос бол QR-ийг qrText-ээс зурна)
      qr_image: img && !img.startsWith('http') ? img.replace(/^data:image\/\w+;base64,/, '') : null,
      qPay_shortUrl: inv.shortUrl ?? null,
      urls: (inv.urls ?? []).map((u: { name: string; logo: string; link: string }) => ({ name: u.name, description: u.name, logo: u.logo, link: u.link })),
    };
  }
  if (QPAY_MODE === 'mock') {
    return {
      invoice_id: `MOCK-${params.senderInvoiceNo}`,
      qr_text: `MINUT-MOCK:${params.senderInvoiceNo}:${params.amount}`,
      qr_image: null,
      qPay_shortUrl: null,
      urls: [],
    };
  }
  return await qpayFetch('/invoice', {
    invoice_code: INVOICE_CODE,
    sender_invoice_no: params.senderInvoiceNo,
    invoice_receiver_code: 'terminal',
    invoice_description: params.description,
    amount: params.amount,
    callback_url: params.callbackUrl,
  });
}

// Нэхэмжлэлийн төлбөр төлөгдсөн эсэхийг QPay-ээс шалгана.
// Callback (webhook)-д шууд итгэхгүй — заавал QPay-ээс дахин баталгаажуулна.
export async function checkInvoicePaid(invoiceId: string, amount: number) {
  if (QPAY_MODE === 'botxon') {
    // Botxon-ы баримт бичгээр GET /invoices/{id} нь «эцсийн үнэн»
    const inv = await botxonFetch(`/invoices/${encodeURIComponent(invoiceId)}`);
    return {
      paid: inv.status === 'paid' && Number(inv.amount) >= amount,
      paymentId: inv.paymentId ? String(inv.paymentId) : `BOTXON-${inv.id}`,
      raw: inv,
    };
  }
  const data = await qpayFetch('/payment/check', {
    object_type: 'INVOICE',
    object_id: invoiceId,
    offset: { page_number: 1, page_limit: 100 },
  });
  const paidRow = (data.rows ?? []).find((r: { payment_status: string }) => r.payment_status === 'PAID');
  const paidAmount = Number(data.paid_amount ?? paidRow?.payment_amount ?? 0);
  return {
    paid: Boolean(paidRow) && paidAmount >= amount,
    paymentId: paidRow?.payment_id ? String(paidRow.payment_id) : null,
    raw: data,
  };
}

// Төлбөрийг шалгаад төлөгдсөн бол өгөгдлийн санд баталгаажуулна.
// webhook болон "шалгах" товч хоёулаа энэ функцийг дуудна.
export async function verifyAndConfirm(
  admin: SupabaseClient,
  payment: { id: string; invoice_id: string | null; amount: number; status: string },
  opts: { trustMock?: boolean } = {},
): Promise<boolean> {
  if (payment.status === 'paid') return true;
  if (!payment.invoice_id) return false;

  let result: { paid: boolean; paymentId: string | null; raw: unknown };
  if (QPAY_MODE === 'mock') {
    if (!opts.trustMock) return false;
    result = { paid: true, paymentId: `MOCK-PAY-${Date.now()}`, raw: { mock: true } };
  } else {
    result = await checkInvoicePaid(payment.invoice_id, payment.amount);
  }

  if (!result.paid) return false;

  const { error } = await admin.rpc('confirm_payment', {
    p_payment_id: payment.id,
    p_qpay_payment_id: result.paymentId,
    p_raw: result.raw,
  });
  if (error) throw error;
  return true;
}
