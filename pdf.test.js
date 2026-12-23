import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuotePDF } from './pdf.js';
import { sampleData } from './domain.js';
test('PDF output is a real PDF and includes quote reference and demo watermark',()=>{
  const {clients,quotes,settings}=sampleData();
  const doc=createQuotePDF(quotes[0],clients[0],settings,true);
  const pdf=doc.output();
  assert.ok(pdf.startsWith('%PDF-'));
  assert.ok(pdf.includes('QF-DEMO-001'));
  assert.ok(pdf.includes('SAMPLE DOCUMENT - DEMO WORKSPACE'));
  assert.ok(doc.getNumberOfPages()>=1);
});
test('long quotation uses multiple pages',()=>{
  const {clients,quotes,settings}=sampleData();
  const quote={...quotes[0],paid:0,discount:0,items:Array.from({length:50},(_,i)=>({description:'Service item '+i+' for the project including installation and material.',quantity:1,rate:100}))};
  const doc=createQuotePDF(quote,clients[0],settings,true);
  assert.ok(doc.getNumberOfPages()>1);
});
