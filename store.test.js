import test from 'node:test';
import assert from 'node:assert/strict';
import { DemoStore } from './store.js';
const storage = () => { const m=new Map(); return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)} };
test('demo data persists and updates by identifier',async()=>{
  const local=storage(),store=new DemoStore(local);
  const initial=await store.read();assert.equal(initial.clients.length,3);
  await store.save('clients',{id:'new',name:'New client'});
  await store.save('clients',{id:'new',name:'Edited'});
  const persisted=await new DemoStore(local).read();
  assert.equal(persisted.clients.length,4);
  assert.equal(persisted.clients.find(c=>c.id==='new').name,'Edited');
  await store.remove('clients','new');
  assert.equal((await store.read()).clients.length,3);
});
test('demo settings persist and reset restores sample records',async()=>{
  const store=new DemoStore(storage());
  await store.save('settings',{business:'Test business',email:'',address:''});
  assert.equal((await store.read()).settings.business,'Test business');
  assert.equal((await store.reset()).settings.business,'CivByte');
});
