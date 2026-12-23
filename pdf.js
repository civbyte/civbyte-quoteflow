import { jsPDF } from 'jspdf';
import { quoteTotals } from './domain.js';

const cash = n => 'INR ' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const safe = text => String(text || '').replace(/[\u0000-\u001f\u007f]/g, ' ');

export function createQuotePDF(quote, client, settings, isDemo = false) {
  const doc = new jsPDF({ unit:'mm', format:'a4' });
  const totals = quoteTotals(quote);
  const width = 210, margin = 16;
  let y = 20;
  const colors = { green:[23,62,57], gray:[91,107,105] };
  function text(value, x, yy, fontSize = 10, color = [30,40,42], align = 'left') {
    doc.setFontSize(fontSize); doc.setTextColor(...color); doc.text(safe(value), x, yy, { align });
  }
  function line() { doc.setDrawColor(220,226,222); doc.line(margin,y,width-margin,y); y+=5; }
  function nextPage() {
    doc.addPage(); y=20;
    doc.setFont('helvetica','bold');
    text('QUOTATION  /  ' + quote.number, margin, y, 11, colors.green);
    y+=10;
  }
  function wrap(value, x, maxWidth, size=10, color=[30,40,42]) {
    doc.setFontSize(size);
    const strings = doc.splitTextToSize(safe(value), maxWidth);
    for (const s of strings) { if (y>270) nextPage(); text(s,x,y,size,color); y+=5; }
  }
  doc.setFillColor(...colors.green); doc.rect(0,0,width,48,'F');
  doc.setFont('helvetica','bold');
  text((settings.business||'QuoteFlow').slice(0,60), margin, 19, 20, [255,255,255]);
  doc.setFont('helvetica','normal'); text(settings.email, margin, 28, 10, [218,236,230]);
  text('QUOTATION', width-margin,19,16,[255,255,255],'right');
  text(quote.number,width-margin,28,10,[218,236,230],'right');
  if (isDemo) text('SAMPLE DOCUMENT - DEMO WORKSPACE',margin,39,10,[220,252,166]);
  y=60;
  doc.setFont('helvetica','bold'); text('PREPARED FOR', margin,y,9,colors.gray);
  text('ISSUED', 110,y,9,colors.gray); text('VALID UNTIL', 150,y,9,colors.gray); y+=7;
  text(client?.name||'Client',margin,y,12,colors.green);
  doc.setFont('helvetica','normal'); text(quote.date,110,y); text(quote.validUntil,150,y); y+=7;
  wrap(client?.email,margin,86); wrap(client?.address,margin,86);
  if (settings.address) wrap('From: '+settings.address,margin,178,9,colors.gray);
  y+=4; doc.setFont('helvetica','bold'); wrap(quote.title,margin,178,15,colors.green); y+=4;
  const tableHead=()=>{ doc.setFillColor(232,240,235);doc.rect(margin,y-5,178,8,'F');doc.setFont('helvetica','bold');text('Description',margin+2,y);text('Qty',130,y,10,colors.green,'right');text('Unit rate',161,y,10,colors.green,'right');text('Amount',192,y,10,colors.green,'right');y+=9; };
  tableHead();
  for(const item of quote.items){
    doc.setFontSize(10);const lines=doc.splitTextToSize(safe(item.description),94);
    if(y+lines.length*5+7>265){nextPage();tableHead();}
    doc.setFont('helvetica','normal');text(item.quantity,130,y,10,[30,40,42],'right');text(cash(item.rate),161,y,9,[30,40,42],'right');text(cash(Math.round(item.quantity * item.rate*100)/100),192,y,9,[30,40,42],'right');
    for(const l of lines){text(l,margin+2,y);y+=5;} y+=2;line();
  }
  if(y>210) nextPage();
  const row=(label,value,bold=false)=>{doc.setFont('helvetica',bold?'bold':'normal');text(label,110,y,11,colors.gray);text(cash(value),192,y,11,colors.green,'right');y+=7;};
  row('Subtotal',totals.subtotal);row('Discount',totals.discount);row('Tax ('+quote.taxRate+'%)',totals.taxAmount);row('Total',totals.total,true);row('Received',totals.paid);row('Balance due',totals.balance,true);
  if(quote.notes){if(y>250)nextPage();y+=6;doc.setFont('helvetica','bold');text('Notes / terms',margin,y,11,colors.green);y+=6;doc.setFont('helvetica','normal');wrap(quote.notes,margin,178);}
  for(let i=1;i<=doc.getNumberOfPages();i++){doc.setPage(i);doc.setFont('helvetica','normal');text('QuoteFlow • '+quote.number,margin,287,8,colors.gray);text(i+' / '+doc.getNumberOfPages(),width-margin,287,8,colors.gray,'right');}
  return doc;
}
