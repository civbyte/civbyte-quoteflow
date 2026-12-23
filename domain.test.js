import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteTotals, paymentStatus, validateClient, validateQuote, metrics, newQuote, toPaise, sampleData } from './domain.js';

const clients = [{ id: 'c1', name: 'Test client' }];
const quote = { ...newQuote('c1'), title:'Test', items:[{description:'Consultation',quantity:3.5,rate:1000}], discount:500,taxRate:18,paid:1000,status:'Accepted' };
test('integer-paise arithmetic handles tax, discounts and partial payments',()=>{
  assert.deepEqual(quoteTotals(quote),{subtotal:3500,discount:500,taxAmount:540,total:3540,paid:1000,balance:2540});
  assert.equal(paymentStatus(quote),'Partial');
  assert.equal(paymentStatus({...quote,paid:3540}),'Paid');
  assert.equal(paymentStatus({...quote,paid:0}),'Unpaid');
});
test('discount and overpayments rejected',()=>{
  assert.throws(()=>quoteTotals({...quote,discount:4000}),/Discount/);
  assert.throws(()=>quoteTotals({...quote,paid:4000}),/Payment/);
});
test('invalid quantity, tax and negative amounts rejected',()=>{
  assert.throws(()=>quoteTotals({...quote,items:[{quantity:0,rate:5}]}),/Quantity/);
  assert.throws(()=>quoteTotals({...quote,taxRate:101}),/Tax/);
  assert.throws(()=>toPaise(-1),/Amount/);
  assert.throws(()=>toPaise('not-money'),/valid/);
});
test('currency rounds per line to nearest paise',()=>{
  assert.equal(quoteTotals({...quote,items:[{quantity:3,rate:0.1},{quantity:2,rate:0.2}],discount:0,taxRate:0,paid:0}).total,0.7);
});
test('client and quote validation checks relationship and required fields',()=>{
  assert.deepEqual(validateClient({name:' A ',email:'a@example.com'}),{name:'A',email:'a@example.com',phone:'',address:''});
  assert.throws(()=>validateClient({name:'',email:'a@example.com'}),/name/);
  assert.throws(()=>validateClient({name:'Demo',email:'invalid'}),/email/);
  assert.throws(()=>validateQuote(quote,[]),/existing client/);
  assert.throws(()=>validateQuote({...quote,title:''},clients),/title/);
  assert.throws(()=>validateQuote({...quote,validUntil:'1999-01-01'},clients),/valid/);
  assert.equal(validateQuote(quote,clients).title,'Test');
});
test('dashboard counts only accepted quotes for payments and sent for pipeline',()=>{
  const m=metrics([quote,{...quote,status:'Sent'},{...quote,status:'Declined'}]);
  assert.equal(m.quotes,3);assert.equal(m.collected,1000);assert.equal(m.balance,2540);assert.equal(m.pipeline,3540);
});
test('sample records are synthetic and valid',()=>{
  const seed=sampleData();assert.equal(seed.clients.length,3);assert.equal(seed.quotes.length,3);
  for(const q of seed.quotes){assert.doesNotThrow(()=>validateQuote(q,seed.clients))}
  assert.ok(seed.clients.every(c=>c.name.includes('Sample')&&c.email.endsWith('@example.com')));
});
