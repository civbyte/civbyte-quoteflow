import './style.css';
import { money, quoteTotals, paymentStatus, validateClient, validateQuote, metrics, newQuote, quoteNumber, today, STATUS } from './domain.js';
import { DemoStore } from './store.js';
import * as cloud from './firebase.js';

const app = document.querySelector('#app');
let mode = null, store = null, data = null, page = 'overview', query = '', filter = 'All', user = null, draft = null, toastTimer, authMode = 'login';
let busy = false;
const icons = {
  overview:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  quotes:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7"/>',
  clients:'<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m13-11a4 4 0 1 0-5-7m7 12a4 4 0 0 1 3 4v2"/><circle cx="9.5" cy="7" r="4"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  arrow:'<path d="m9 6 6 6-6 6"/>',
  logout:'<path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h12"/>',
  trend:'<path d="m3 17 6-6 4 4 8-8m-6 0h6v6"/>',
  wallet:'<path d="M3 6h18v14H3zM3 10h18m-5 5h2"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  check:'<path d="m5 12 5 5L19 8"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  edit:'<path d="m14 4 6 6-10 10H4v-6zM12 6l6 6"/>',
  trash:'<path d="M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
};
const icon=(name, cls='')=> '<svg class="icon '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||'')+'</svg>';
const e = (s='') => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formatDate = date => date ? new Date(date+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : '—';
const badge = s=>'<span class="badge '+e(s.toLowerCase())+'">'+e(s)+'</span>';
const label = (name, inner) => '<label class="field"><span>'+name+'</span>'+inner+'</label>';
const input = (name,value='',type='text',attrs='')=> '<input name="'+name+'" type="'+type+'" value="'+e(value)+'" '+attrs+'>';
const initial = (name='') => name.trim().slice(0,1).toUpperCase() || '?';
const findClient = id => data.clients.find(c=>c.id===id);
function notify(message, error=false) {
  const item=document.getElementById('toast');
  if(!item)return;
  clearTimeout(toastTimer);item.textContent=message;item.className='toast show'+(error?' error':'');toastTimer=setTimeout(()=>item.className='toast',4400);
}
const errorMessage = error => {
  const code=error?.code;
  const mapping={'auth/invalid-credential':'Email or password is incorrect.','auth/email-already-in-use':'This email already has an account.','auth/weak-password':'Choose a stronger password (at least 8 characters).','auth/too-many-requests':'Try again later. Firebase has rate-limited this request.','auth/network-request-failed':'Network unavailable. Please check your connection.','permission-denied':'Access denied. Verify your email and confirm Firestore rules are deployed.'};
  return mapping[code] || error?.message || 'Something went wrong.';
};
function brand(){return '<div class="brand"><span class="brand-mark"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 5h18v18H16l-5 4v-4H7z" fill="currentColor"/><path d="M12 11h8m-8 5h8" stroke="#153d36" stroke-width="2" stroke-linecap="round"/></svg></span><div><strong>QuoteFlow<span>.</span></strong><small>by CivByte</small></div></div>'}
function setTitle(title){document.title = title+' | QuoteFlow'}
function renderAuth(message='') {
  setTitle('Sign in');
  const signup=authMode==='register';
  app.innerHTML='<main class="auth-shell"><section class="auth-brand-panel">'+brand()+'<div class="auth-statement"><p class="eyebrow">WORK SMARTER. QUOTE BETTER.</p><h1>From the first conversation to the final payment.</h1><p>A focused workspace for small businesses, contractors and independent professionals.</p><div class="auth-stat-row"><div><strong>01</strong><span>Manage clients</span></div><div><strong>02</strong><span>Build quotes</span></div><div><strong>03</strong><span>Track payment</span></div></div></div><span class="auth-footer">A CivByte portfolio project • © '+new Date().getFullYear()+'</span></section><section class="auth-form-panel"><div class="auth-form-wrap"><p class="eyebrow dark">YOUR WORKSPACE</p><h2>'+(signup?'Create an account':'Welcome back')+'</h2><p class="muted">'+(signup?'Use your email to create a private workspace.':'Sign in to manage your quotes and clients.')+'</p>'+(cloud.configured?'':'<div class="notice">Cloud authentication is not configured. Explore the fully interactive local demo below; no real verification emails are sent.</div>')+'<form id="auth-form">'+label('Email address',input('email','','email','required autocomplete="email" placeholder="you@company.com"'))+label('Password',input('password','','password','required minlength="'+(signup?'8':'1')+'" autocomplete="'+(signup?'new-password':'current-password')+'" placeholder="'+(signup?'At least 8 characters':'Your password')+'"'))+'<p id="auth-message" class="form-message" role="alert">'+e(message)+'</p><button class="button primary wide" type="submit" '+(!cloud.configured?'disabled':'')+'>'+(signup?'Create account':'Sign in')+'</button></form><div class="auth-links"><button class="text-button" data-action="auth-toggle">'+(signup?'Already registered? Sign in':'New to QuoteFlow? Create account')+'</button>'+(!signup?'<button class="text-button" data-action="reset-password">Forgot password?</button>':'')+'</div><div class="divider"><span>or preview the app</span></div><button class="button secondary wide" data-action="demo">Explore interactive demo '+icon('arrow')+'</button><p class="auth-note">Demo records are fictional and stay in this browser. No account required.</p></div></section></main><div id="toast" class="toast" role="status"></div>';
}
function renderVerification(message='') {
  setTitle('Verify email');
  app.innerHTML='<main class="verification"><div class="verification-card">'+brand()+'<span class="verification-icon">✉</span><h1>Verify your email</h1><p>Firebase requires a verified email to access your workspace. Open the verification link sent to <strong>'+e(user?.email)+'</strong>, then come back here.</p><button class="button primary wide" data-action="verify-check">I have verified my email</button><button class="button secondary wide" data-action="verify-resend">Resend verification email</button><button class="text-button" data-action="logout">Sign out</button><p role="alert" class="form-message">'+e(message)+'</p></div></main><div id="toast" class="toast" role="status"></div>';
}
function showLoading(message='Loading workspace…'){app.innerHTML='<main class="loading">'+brand()+'<p>'+e(message)+'</p></main>';} 
function renderCloudError(error) {
  app.innerHTML='<main class="verification"><div class="verification-card">'+brand()+'<h1>Workspace unavailable</h1><p>'+e(errorMessage(error))+'</p><button class="button primary wide" data-action="retry-cloud">Retry workspace</button><button class="text-button" data-action="logout">Sign out</button></div></main><div id="toast" class="toast" role="status"></div>';
}
async function startDemo(){mode='demo';store=new DemoStore();page='overview';data=await store.read();render();}
async function startCloud(current){user=current;mode='cloud';if(!current.emailVerified){renderVerification();return;}store=new cloud.CloudStore(current.uid);showLoading();try{data=await store.read();page='overview';render();}catch(error){renderCloudError(error);}}
async function refresh(message){data=await store.read();render();if(message)notify(message)}
function navItem(id, title){return '<button class="nav-item '+(page===id?'active':'')+'" data-page="'+id+'">'+icon(id)+'<span>'+title+'</span>'+(page===id?'<i></i>':'')+'</button>'}
function render() {
  if(!data){renderAuth();return;}
  const names={overview:'Overview',quotes:'Quotations',clients:'Clients',settings:'Settings'};setTitle(names[page]);
  app.innerHTML='<div class="app-shell"><aside class="sidebar">'+brand()+'<p class="nav-label">WORKSPACE</p><nav>'+navItem('overview','Overview')+navItem('quotes','Quotations')+navItem('clients','Clients')+navItem('settings','Settings')+'</nav><div class="sidebar-bottom"><div class="workspace-card"><span class="workspace-avatar">'+e(initial(data.settings.business))+'</span><div><strong>'+e(data.settings.business)+'</strong><small>'+(mode==='demo'?'Demo workspace':'Private workspace')+'</small></div></div><button class="nav-item logout" data-action="logout">'+icon('logout')+'<span>'+(mode==='demo'?'Exit demo':'Sign out')+'</span></button></div></aside><div class="main-shell"><header class="topbar"><div class="breadcrumbs"><span>Workspace</span>'+icon('arrow')+'<strong>'+names[page]+'</strong></div><div class="top-right">'+(mode==='demo'?'<span class="demo-indicator"><span></span> Local demo</span>':'<span class="demo-indicator"><span></span> Verified email</span>')+'<span class="top-avatar">'+e(initial(user?.email||'Demo'))+'</span></div></header><main class="content" id="content">'+(mode==='demo'?'<div class="demo-banner"><div><strong>Demo workspace</strong><span>Sample data only • changes saved on this device</span></div><button class="text-button" data-action="reset-demo">Reset sample data</button></div>':'')+({overview:overview,quotes:quotesPage,clients:clientsPage,settings:settingsPage}[page]())+'</main><footer class="app-footer">QuoteFlow by CivByte <span>Built for straightforward quoting.</span></footer></div></div><div id="modal-root"></div><div id="toast" class="toast" role="status"></div>';
}
function header(kicker,title,sub,button=''){return '<div class="page-head"><div><p class="eyebrow dark">'+kicker+'</p><h1>'+title+'</h1><p class="muted">'+sub+'</p></div>'+button+'</div>'}
function newQuoteButton(){return '<button class="button primary" data-action="new-quote">'+icon('plus')+' New quotation</button>'}
function stat(title,value,desc,i){return '<article class="stat-card"><span class="stat-icon">'+icon(i)+'</span><p>'+title+'</p><strong>'+value+'</strong><small>'+desc+'</small></article>'}
function overview(){
  const m=metrics(data.quotes);
  const outstanding=Math.max(0,m.balance), total=m.collected+outstanding, percent=total?Math.round(m.collected/total*100):0;
  const recent=[...data.quotes].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  return header('YOUR BUSINESS AT A GLANCE','Overview','Manage opportunities, approved work and incoming payments.',newQuoteButton())+
    '<section class="stats">'+stat('Total quotations',m.quotes,'All statuses','quotes')+stat('Open pipeline',money(m.pipeline),'Sent, awaiting acceptance','trend')+stat('Received',money(m.collected),'Accepted quotes only','wallet')+stat('Outstanding',money(m.balance),'Balance on accepted quotes','clock')+'</section>'+
    '<section class="insight-grid"><article class="panel health"><div class="panel-head"><div><h2>Payment collection</h2><p>Accepted quotations</p></div><span class="soft-pill">'+percent+'% collected</span></div><div class="progress-bar" aria-label="'+percent+'% collected"><div style="width:'+percent+'%"></div></div><div class="payment-split"><div><small><i class="dot green"></i> Received</small><strong>'+money(m.collected)+'</strong></div><div><small><i class="dot sand"></i> Outstanding</small><strong>'+money(outstanding)+'</strong></div></div></article><article class="panel quick"><div class="panel-head"><div><h2>Quick actions</h2><p>Keep the workflow moving</p></div></div><button class="quick-action" data-action="new-client"><span class="quick-icon">'+icon('clients')+'</span><span><strong>Add a client</strong><small>Save customer contact details</small></span>'+icon('arrow')+'</button><button class="quick-action" data-action="new-quote"><span class="quick-icon">'+icon('quotes')+'</span><span><strong>Prepare a quotation</strong><small>Calculate items, tax & total</small></span>'+icon('arrow')+'</button></article></section>'+
    '<section class="panel table-panel"><div class="panel-head"><div><h2>Recent quotations</h2><p>Your latest client documents</p></div><button data-page="quotes" class="text-button">View all '+icon('arrow')+'</button></div>'+quoteTable(recent)+'</section>';
}
function quoteTable(quotes){
  if(!quotes.length)return '<div class="empty"><span>'+icon('quotes')+'</span><h3>No quotations yet</h3><p>Create a quotation to start tracking your work.</p>'+newQuoteButton()+'</div>';
  return '<div class="table-scroll"><table><thead><tr><th>Quotation</th><th>Client</th><th>Total</th><th>Status</th><th>Payment</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>'+quotes.map(q=>'<tr><td><button class="table-title" data-action="edit-quote" data-id="'+e(q.id)+'">'+e(q.title)+'</button><small>'+e(q.number)+' · '+formatDate(q.date)+'</small></td><td>'+e(findClient(q.clientId)?.name||'Deleted client')+'</td><td class="amount">'+money(quoteTotals(q).total)+'</td><td>'+badge(q.status)+'</td><td>'+badge(paymentStatus(q))+'</td><td><button class="icon-button" title="Download PDF" aria-label="Download '+e(q.number)+' PDF" data-action="pdf" data-id="'+e(q.id)+'">'+icon('download')+'</button><button class="icon-button" title="Edit" aria-label="Edit '+e(q.number)+'" data-action="edit-quote" data-id="'+e(q.id)+'">'+icon('edit')+'</button></td></tr>').join('')+'</tbody></table></div>';
}
function quotesPage(){
  const result=data.quotes.filter(q=>(filter==='All'||q.status===filter)&&[q.title,q.number,findClient(q.clientId)?.name||''].some(s=>s.toLowerCase().includes(query.toLowerCase())));
  return header('QUOTATION MANAGEMENT','Quotations','Create estimates, share PDFs and track payments.',newQuoteButton())+'<section class="panel table-panel"><div class="toolbar"><div class="filter-tabs">'+['All',...STATUS].map(s=>'<button class="filter '+(filter===s?'active':'')+'" data-filter="'+s+'">'+s+'</button>').join('')+'</div><label class="search">'+icon('search')+'<input id="quote-search" placeholder="Search quotations" aria-label="Search quotations" value="'+e(query)+'"></label></div><div id="quote-results">'+quoteTable(result)+'</div></section>';
}
function clientsPage(){
  return header('RELATIONSHIPS','Clients','Keep contacts organized and link them to quotations.','<button class="button primary" data-action="new-client">'+icon('plus')+' Add client</button>')+
    '<section class="client-grid">'+(data.clients.length?data.clients.map(c=>'<article class="panel client-card"><div class="client-top"><span class="client-avatar">'+e(initial(c.name))+'</span><div><h2>'+e(c.name)+'</h2><p>'+e(c.email||'No email added')+'</p></div></div><div class="client-meta"><p>'+e(c.phone||'No phone added')+'</p><p>'+e(c.address||'No address added')+'</p></div><div class="client-bottom"><span>'+data.quotes.filter(q=>q.clientId===c.id).length+' quotations</span><div><button class="text-button" data-action="edit-client" data-id="'+e(c.id)+'">Edit</button><button class="icon-button danger" data-action="delete-client" data-id="'+e(c.id)+'" aria-label="Delete '+e(c.name)+'" title="Delete client">'+icon('trash')+'</button></div></div></article>').join(''):'<div class="panel empty"><h3>No clients yet</h3><p>Add one to prepare a quotation.</p></div>')+'</section>';
}
function settingsPage(){const s=data.settings;return header('BUSINESS PROFILE','Settings','Personalize the details printed on your quotations.')+'<section class="panel settings-panel"><h2>Document branding</h2><p class="muted">These fields appear on generated PDFs.</p><form id="settings-form">'+label('Business name',input('business',s.business,'text','required maxlength="100"'))+label('Business email',input('email',s.email,'email','maxlength="150"'))+label('Business address','<textarea name="address" maxlength="500" rows="4">'+e(s.address)+'</textarea>')+'<p class="form-message" role="alert"></p><button class="button primary">Save settings</button></form></section>'}
function modal(title,desc,content,cls=''){
  const target=document.getElementById('modal-root');target.innerHTML='<div class="modal-overlay"><section class="modal '+cls+'" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-header"><div><h2 id="modal-title">'+title+'</h2><p>'+desc+'</p></div><button class="icon-button" data-action="close-modal" aria-label="Close">'+icon('close')+'</button></div>'+content+'</section></div>';target.querySelector('input,select,button')?.focus();
}
function closeModal(){document.getElementById('modal-root').innerHTML='';draft=null}
function clientModal(client={}){
  modal(client.id?'Edit client':'Add client','Contact details are kept in your workspace.','<form id="client-form" data-id="'+e(client.id||'')+'"><div class="modal-body">'+label('Client / company name',input('name',client.name||'','text','required maxlength="100"'))+label('Email',input('email',client.email||'','email','maxlength="150"'))+label('Phone',input('phone',client.phone||'','tel','maxlength="50"'))+label('Address','<textarea name="address" maxlength="500" rows="3">'+e(client.address||'')+'</textarea>')+'<p class="form-message" role="alert"></p></div><div class="modal-footer"><button type="button" class="button secondary" data-action="close-modal">Cancel</button><button class="button primary">Save client</button></div></form>');
}
function quoteModal(quote){
  if(!data.clients.length){notify('Add a client before preparing a quotation.');clientModal();return}
  draft=structuredClone(quote||newQuote(data.clients[0].id));
  renderQuoteModal();
}
function renderQuoteModal(){
  const q=draft;
  const lineRows=q.items.map((line,i)=>'<div class="line-row"><input data-line="'+i+'" data-key="description" aria-label="Item '+(i+1)+' description" value="'+e(line.description)+'" required maxlength="160" placeholder="Service or material"><input data-line="'+i+'" data-key="quantity" aria-label="Item '+(i+1)+' quantity" type="number" min=".001" max="1000000" step="any" value="'+e(line.quantity)+'" required><input data-line="'+i+'" data-key="rate" aria-label="Item '+(i+1)+' rate" type="number" min="0" step=".01" value="'+e(line.rate)+'" required><span class="line-value" data-line-total="'+i+'"></span><button type="button" class="icon-button danger" data-action="remove-line" data-id="'+i+'" aria-label="Remove item '+(i+1)+'" '+(q.items.length===1?'disabled':'')+'>'+icon('trash')+'</button></div>').join('');
  modal(q.id?'Edit quotation '+e(q.number):'New quotation','Set the scope, price and payment details.','<form id="quote-form"><div class="modal-body quote-body"><div class="form-grid">'+label('Title',input('title',q.title,'text','maxlength="100" required placeholder="e.g. Office refurbishment"'))+label('Client','<select name="clientId" aria-label="Client" required>'+data.clients.map(c=>'<option value="'+e(c.id)+'" '+(c.id===q.clientId?'selected':'')+'>'+e(c.name)+'</option>').join('')+'</select>')+label('Issue date',input('date',q.date,'date','required'))+label('Valid until',input('validUntil',q.validUntil,'date','required'))+label('Quote status','<select name="status" aria-label="Quote status">'+STATUS.map(s=>'<option '+(s===q.status?'selected':'')+'>'+s+'</option>').join('')+'</select>')+label('Paid amount (INR)',input('paid',q.paid,'number','min="0" step=".01" required'))+'</div><h3 class="section-label">LINE ITEMS</h3><div class="line-labels"><span>Description</span><span>Qty</span><span>Unit rate (INR)</span><span>Line total</span><span></span></div><div id="line-items">'+lineRows+'</div><button type="button" class="text-button add-line" data-action="add-line">'+icon('plus')+' Add item</button><div class="quote-calculation"><div><div class="form-grid">'+label('Discount (INR)',input('discount',q.discount,'number','min="0" step=".01" required'))+label('Tax rate (%)',input('taxRate',q.taxRate,'number','min="0" max="100" step=".01" required'))+'</div>'+label('Notes / terms','<textarea name="notes" maxlength="1000" rows="3">'+e(q.notes)+'</textarea>')+'</div><aside class="totals" id="totals"></aside></div><p class="form-message" role="alert"></p></div><div class="modal-footer">'+(q.id?'<button type="button" class="text-button danger delete-quote" data-action="delete-quote" data-id="'+e(q.id)+'">'+icon('trash')+' Delete</button>':'')+'<button type="button" class="button secondary" data-action="close-modal">Cancel</button><button class="button primary">Save quotation</button></div></form>','quote-modal');updateTotals();
}
function syncDraft(){const f=document.getElementById('quote-form');if(!f||!draft)return;for(const [k,v] of new FormData(f)) draft[k]=['discount','taxRate','paid'].includes(k)?Number(v):v;f.querySelectorAll('[data-line]').forEach(x=>{draft.items[Number(x.dataset.line)][x.dataset.key]=x.dataset.key==='description'?x.value:Number(x.value)});}
function updateTotals(){if(!draft)return;try{const t=quoteTotals(draft);document.getElementById('totals').innerHTML=[['Subtotal',t.subtotal],['Discount',-t.discount],['Tax',t.taxAmount],['Total',t.total],['Received',t.paid],['Balance due',t.balance]].map(([k,v])=>'<div class="'+(k==='Total'||k==='Balance due'?'bold':'')+'"><span>'+k+'</span><strong>'+money(v)+'</strong></div>').join('')}catch(err){document.getElementById('totals').innerHTML='<p class="form-message">'+e(err.message)+'</p>'}draft.items.forEach((line,i)=>{const el=document.querySelector('[data-line-total="'+i+'"]');if(el)el.textContent=money(line.quantity*line.rate||0)})}
async function run(button, fn){if(busy)return;busy=true;if(button)button.disabled=true;try{await fn()}catch(err){const el=document.querySelector('.modal .form-message')||document.querySelector('form .form-message');if(el)el.textContent=errorMessage(err);else notify(errorMessage(err),true)}finally{busy=false;if(button?.isConnected)button.disabled=false}}
document.addEventListener('input',ev=>{
  if(ev.target.closest('#quote-form')){syncDraft();updateTotals()}
  if(ev.target.id==='quote-search'){query=ev.target.value;const result=data.quotes.filter(q=>(filter==='All'||q.status===filter)&&[q.title,q.number,findClient(q.clientId)?.name||''].some(s=>s.toLowerCase().includes(query.toLowerCase())));document.getElementById('quote-results').innerHTML=quoteTable(result)}
});
document.addEventListener('change',ev=>{if(ev.target.closest('#quote-form')){syncDraft();updateTotals()}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&document.querySelector('.modal'))closeModal()});
document.addEventListener('click', async ev=>{
  const btn=ev.target.closest('[data-action],[data-page],[data-filter]');if(!btn)return;
  if(btn.dataset.page){page=btn.dataset.page;query='';filter='All';render();return}
  if(btn.dataset.filter){filter=btn.dataset.filter;render();return}
  const {action,id}=btn.dataset;
  const quote=()=>data.quotes.find(q=>q.id===id);
  await run(btn,async()=>{
    switch(action){
      case 'demo': await startDemo();break;
      case 'auth-toggle': authMode=authMode==='login'?'register':'login';renderAuth();break;
      case 'reset-password': {if(!cloud.configured)throw Error('Firebase is not configured.');const email=document.querySelector('[name=email]').value.trim();if(!email)throw Error('Enter your email address first.');await cloud.resetPassword(email);renderAuth('If this address belongs to an account, Firebase sends a reset link.');break}
      case 'retry-cloud': await startCloud(user);break;
      case 'verify-resend':await cloud.verifyAgain();renderVerification('Verification email requested. Check your inbox.');break;
      case 'verify-check':{const verified=await cloud.checkVerified();if(verified.emailVerified)await startCloud(verified);else renderVerification('Email is not yet verified. Open the link and retry.');break}
      case 'logout': if(mode==='cloud')await cloud.logout();mode=null;user=null;data=null;store=null;renderAuth();break;
      case 'reset-demo': if(confirm('Reset the local demo? All locally edited sample data will be replaced.')){data=await store.reset();render();notify('Demo reset.')}break;
      case 'new-client':clientModal();break;
      case 'edit-client':clientModal(findClient(id));break;
      case 'delete-client':if(data.quotes.some(q=>q.clientId===id))throw Error('Delete or reassign this client’s quotations first.');if(confirm('Delete this client?')){await store.remove('clients',id);await refresh('Client deleted.')}break;
      case 'new-quote':quoteModal();break;
      case 'edit-quote':quoteModal(quote());break;
      case 'add-line':syncDraft();if(draft.items.length>=50)throw Error('Maximum 50 line items.');draft.items.push({description:'',quantity:1,rate:0});renderQuoteModal();break;
      case 'remove-line':syncDraft();if(draft.items.length>1)draft.items.splice(Number(id),1);renderQuoteModal();break;
      case 'close-modal':closeModal();break;
      case 'delete-quote':if(confirm('Delete this quotation permanently?')){await store.remove('quotes',id);closeModal();await refresh('Quotation deleted.')}break;
      case 'pdf':{const {createQuotePDF}=await import('./pdf.js');const q=quote();createQuotePDF(q,findClient(q.clientId),data.settings,mode==='demo').save(q.number+'.pdf');notify('PDF generated.');break}
    }
  })
});
document.addEventListener('submit',async ev=>{
  const form=ev.target;ev.preventDefault();const payload=Object.fromEntries(new FormData(form));const submit=form.querySelector('[type=submit]')||form.querySelector('button:not([type=button])');
  await run(submit,async()=>{
    if(form.id==='auth-form'){if(!cloud.configured)throw Error('Cloud authentication is not configured.');if(authMode==='register'){const current=await cloud.register(payload.email.trim(),payload.password);user=current;renderVerification('Verification email requested.')}else await cloud.login(payload.email.trim(),payload.password);return}
    if(form.id==='client-form'){const clean=validateClient(payload),existing=findClient(form.dataset.id);await store.save('clients',{...clean,id:existing?.id||crypto.randomUUID(),createdAt:existing?.createdAt||today()});closeModal();await refresh(existing?'Client updated.':'Client created.');return}
    if(form.id==='quote-form'){syncDraft();const clean=validateQuote(draft,data.clients);const value={...clean,id:draft.id||crypto.randomUUID(),number:draft.number||quoteNumber()};await store.save('quotes',value);closeModal();await refresh('Quotation saved.');return}
    if(form.id==='settings-form'){const values=validateClient({name:payload.business,email:payload.email,address:payload.address});await store.save('settings',{business:values.name,email:values.email,address:values.address});await refresh('Settings saved.')}
  })
});
renderAuth();
cloud.listen(async current=>{if(mode==='demo')return;if(current){await startCloud(current)}else if(mode==='cloud'){mode=null;data=null;store=null;user=null;renderAuth()}}).catch(error=>renderAuth(errorMessage(error)));
