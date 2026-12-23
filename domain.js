export const STATUS = ['Draft', 'Sent', 'Accepted', 'Declined'];
export const CURRENCY = 'INR';

export function money(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 2 }).format(value);
}

export function toPaise(value) {
  if (value === '' || value === null || !Number.isFinite(Number(value))) throw new Error('Enter a valid amount.');
  const n = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(n) || n < 0 || n > 100000000000) throw new Error('Amount must be between zero and ₹1,000,000,000.');
  return n;
}

export function quoteTotals(quote) {
  const lines = quote.items || [];
  const subtotal = lines.reduce((sum, line) => {
    const quantity = Number(line.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1000000) throw new Error('Quantity must be greater than 0 and no more than 1,000,000.');
    return sum + Math.round(quantity * toPaise(line.rate));
  }, 0);
  if (!Number.isSafeInteger(subtotal) || subtotal > 100000000000) throw new Error('Quote amount is too large.');
  const discount = toPaise(quote.discount || 0);
  if (discount > subtotal) throw new Error('Discount cannot exceed subtotal.');
  const tax = Number(quote.taxRate || 0);
  if (!Number.isFinite(tax) || tax < 0 || tax > 100) throw new Error('Tax rate must be 0–100%.');
  const taxAmount = Math.round((subtotal - discount) * tax / 100);
  const total = subtotal - discount + taxAmount;
  const paid = toPaise(quote.paid || 0);
  if (paid > total) throw new Error('Payment cannot exceed total.');
  return { subtotal: subtotal / 100, discount: discount / 100, taxAmount: taxAmount / 100, total: total / 100, paid: paid / 100, balance: (total - paid) / 100 };
}

export function paymentStatus(q) {
  const { paid, balance, total } = quoteTotals(q);
  return total === 0 || balance === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
}

export function validateClient(client) {
  const name = String(client.name || '').trim();
  const email = String(client.email || '').trim();
  const phone = String(client.phone || '').trim();
  const address = String(client.address || '').trim();
  if (!name || name.length > 100) throw new Error('Client name is required (maximum 100 characters).');
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150)) throw new Error('Enter a valid client email.');
  if (phone.length > 50 || address.length > 500) throw new Error('Client details are too long.');
  return { name, email, phone, address };
}

export function validateQuote(quote, clients) {
  if (!clients.some(c => c.id === quote.clientId)) throw new Error('Choose an existing client.');
  if (!STATUS.includes(quote.status)) throw new Error('Invalid quote status.');
  const title = String(quote.title || '').trim();
  if (!title || title.length > 100) throw new Error('Quote title is required (maximum 100 characters).');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(quote.date || '') || !/^\d{4}-\d{2}-\d{2}$/.test(quote.validUntil || '') || quote.validUntil < quote.date) throw new Error('Choose a valid issue and expiry date.');
  if (!Array.isArray(quote.items) || quote.items.length < 1 || quote.items.length > 50) throw new Error('Add between 1 and 50 line items.');
  const items = quote.items.map(line => {
    const description = String(line.description || '').trim();
    if (!description || description.length > 160) throw new Error('Each line item needs a description (maximum 160 characters).');
    return { description, quantity: Number(line.quantity), rate: toPaise(line.rate) / 100 };
  });
  const notes = String(quote.notes || '').trim();
  if (notes.length > 1000) throw new Error('Notes cannot exceed 1,000 characters.');
  const clean = { clientId: quote.clientId, title, date: quote.date, validUntil: quote.validUntil, status: quote.status, items, discount: toPaise(quote.discount || 0) / 100, taxRate: Number(quote.taxRate || 0), paid: toPaise(quote.paid || 0) / 100, notes };
  quoteTotals(clean);
  return clean;
}

export function metrics(quotes) {
  const active = quotes.filter(q => q.status === 'Accepted');
  const cents = (v, k) => v.reduce((sum, q) => sum + toPaise(quoteTotals(q)[k]), 0) / 100;
  return { quotes: quotes.length, pipeline: cents(quotes.filter(q => q.status === 'Sent'), 'total'), accepted: cents(active, 'total'), collected: cents(active, 'paid'), balance: cents(active, 'balance') };
}

export const today = () => new Date().toISOString().slice(0, 10);
export const addDays = (date, days) => {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export function newQuote(clientId = '') {
  const date = today();
  return { clientId, title: '', date, validUntil: addDays(date, 30), status: 'Draft', discount: 0, taxRate: 0, paid: 0, notes: '', items: [{ description: '', quantity: 1, rate: 0 }] };
}

export function quoteNumber() {
  return 'QF-' + today().slice(0,4) + '-' + crypto.randomUUID().slice(0,8).toUpperCase();
}

export function sampleData() {
  const date = today(), validUntil = addDays(date, 30);
  const clients = [
    { id: 'sample-c1', name: 'Studio Pine (Sample)', email: 'studio@example.com', phone: '', address: 'Demo address, Bengaluru', createdAt: date },
    { id: 'sample-c2', name: 'Northstar Interiors (Sample)', email: 'northstar@example.com', phone: '', address: 'Demo address, Delhi', createdAt: date },
    { id: 'sample-c3', name: 'Blue Oak Works (Sample)', email: 'blueoak@example.com', phone: '', address: 'Demo address, Mumbai', createdAt: date },
  ];
  const quotes = [
    { ...newQuote('sample-c1'), id: 'sample-q1', number: 'QF-DEMO-001', title: 'Studio workspace refurbishment', date, validUntil, status: 'Accepted', items: [{ description: 'Site survey and drawings', quantity: 1, rate: 12000 }, { description: 'Joinery installation', quantity: 12, rate: 3500 }], discount: 1000, taxRate: 18, paid: 25000, notes: 'Illustrative sample only; no live customer.' },
    { ...newQuote('sample-c2'), id: 'sample-q2', number: 'QF-DEMO-002', title: 'Retail signage and fit-out', date, validUntil, status: 'Sent', items: [{ description: 'Material and installation', quantity: 25, rate: 2900 }], taxRate: 18, notes: 'Illustrative sample.' },
    { ...newQuote('sample-c3'), id: 'sample-q3', number: 'QF-DEMO-003', title: 'Office layout consultation', date, validUntil, status: 'Draft', items: [{ description: 'Consulting session', quantity: 3, rate: 2500 }], notes: 'Illustrative sample.' },
  ];
  return { clients, quotes, settings: { business: 'CivByte', email: 'contact@civbyte.online', address: '' } };
}
