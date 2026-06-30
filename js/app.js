/**
 * ClutterFree NG — App Utilities
 */
const App = {
  CATEGORIES: [
    {id:'appliances', name:'Home Appliances',emoji:'🏠'},{id:'furniture',name:'Furniture',emoji:'🛋️'},
    {id:'cars',name:'Cars',emoji:'🚗'},{id:'gadgets',name:'Gadgets',emoji:'📱'},
    {id:'electronics',name:'Electronics',emoji:'💻'},{id:'property',name:'Property',emoji:'🏡'},
    {id:'fashion',name:'Fashion',emoji:'👗'},{id:'other',name:'Other',emoji:'📦'},
  ],
  CONDITIONS:[{id:'new',name:'Brand New'},{id:'excellent',name:'Excellent'},{id:'good',name:'Good'},{id:'fair',name:'Fair'}],
  STATUS_META:{
    pending_review:     {label:'Under Review',       cls:'badge-pending'},
    approved:           {label:'Live',               cls:'badge-approved'},
    reserved:           {label:'Reserved',           cls:'badge-escrow'},
    rejected:           {label:'Rejected',           cls:'badge-rejected'},
    suspended:          {label:'Suspended',          cls:'badge-rejected'},
    sold:               {label:'Sold',               cls:'badge-sold'},
    pending_payment:    {label:'Awaiting Payment',   cls:'badge-pending'},
    payment_confirmed:  {label:'In Escrow 🔒',       cls:'badge-escrow'},
    completed:          {label:'Completed ✅',       cls:'badge-completed'},
    cancelled:          {label:'Cancelled',          cls:'badge-rejected'},
    refunded:           {label:'Refunded',           cls:'badge-pending'},
    disputed:           {label:'Disputed',           cls:'badge-rejected'},
  },
  cat(id)     { return this.CATEGORIES.find(c=>c.id===id)||{name:id,emoji:'📦'}; },
  catEmoji(id){ return this.cat(id).emoji; },
  catName(id) { return this.cat(id).name; },
  badge(s)    { const m=this.STATUS_META[s]||{label:s,cls:''}; return `<span class="badge ${m.cls}">${m.label}</span>`; },
  money(n)    { return '₦'+Number(n||0).toLocaleString('en-NG'); },
  timeAgo(d)  {
    const s=Math.floor((Date.now()-new Date(d))/1000);
    if(s<60) return 'just now'; if(s<3600) return Math.floor(s/60)+'m ago';
    if(s<86400) return Math.floor(s/3600)+'h ago'; if(s<604800) return Math.floor(s/86400)+'d ago';
    return new Date(d).toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'});
  },
  dateStr(d)  { if(!d)return'—'; return new Date(d).toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'}); },
  dateTime(d) { if(!d)return'—'; return new Date(d).toLocaleString('en-NG',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}); },
  esc(s)      { const e=document.createElement('div');e.textContent=String(s||'');return e.innerHTML; },
  param(k)    { return new URLSearchParams(window.location.search).get(k); },
  debounce(fn,ms=400){ let t; return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);}; },

  listingCard(l, base='/pages/shared/listing.html') {
    const img=l.images?.length
      ?`<img src="${l.images[0]}" alt="${this.esc(l.title)}" style="width:100%;height:200px;object-fit:cover;"/>`
      :`<div style="width:100%;height:200px;background:var(--purple-light);display:flex;align-items:center;justify-content:center;font-size:52px;">${this.catEmoji(l.category)}</div>`;
    const feat=l.isFeatured?`<div style="position:absolute;top:10px;left:10px;background:var(--amber);color:var(--navy);padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;">⭐ FEATURED</div>`:'';
    return `<div class="listing-card" onclick="window.location.href='${base}?id=${l.id}'">
      <div style="position:relative;overflow:hidden;">${img}${feat}</div>
      <div class="listing-card-body">
        <div class="listing-card-category">${this.catName(l.category)} · ${this.esc(l.condition||'')}</div>
        <div class="listing-card-title">${this.esc(l.title)}</div>
        <div class="listing-card-location">📍 ${this.esc(l.location)}</div>
        <div class="listing-card-footer">
          <div class="listing-card-price">${this.money(l.price)}</div>
          <div class="escrow-shield">🛡️ Protected</div>
        </div>
      </div></div>`;
  },

  toast(msg,type='info',ms=4000){
    let box=document.getElementById('_tb');
    if(!box){box=document.createElement('div');box.id='_tb';box.style.cssText='position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:10px;max-width:340px;';document.body.appendChild(box);}
    const clr={success:'#10B981',error:'#EF4444',info:'#7C3AED',warning:'#F59E0B'};
    const t=document.createElement('div');
    t.style.cssText=`background:#fff;border-left:4px solid ${clr[type]||clr.info};padding:14px 18px;border-radius:10px;box-shadow:0 4px 20px rgba(0,0,0,.15);font-size:14px;font-weight:500;`;
    t.textContent=msg;box.appendChild(t);
    setTimeout(()=>{t.style.opacity='0';t.style.transition='opacity .3s';setTimeout(()=>t.remove(),300);},ms);
  },

  openModal(id)  { document.getElementById(id)?.classList.add('open'); },
  closeModal(id) { document.getElementById(id)?.classList.remove('open'); },

  loading(show,msg='Loading…'){
    let el=document.getElementById('_gL');
    if(show){if(!el){el=document.createElement('div');el.id='_gL';el.className='loading-overlay';el.innerHTML=`<div class="spinner"></div><div style="margin-top:12px;font-weight:600;color:var(--purple);">${msg}</div>`;document.body.appendChild(el);}}
    else el?.remove();
  },

  renderNavUser(){
    const p=Auth.getCurrentProfile();
    const d=document.getElementById('navAuth');
    if(!d)return;
    if(p){
      const c=DB.Notifications.getUnreadCount(p.id);
      const url=p.role==='admin'?'/admin/index.html':p.role==='seller'?'/pages/seller/dashboard.html':'/pages/buyer/dashboard.html';
      d.innerHTML=`<a href="/pages/shared/notifications.html" class="btn-ghost" style="position:relative;">🔔${c>0?`<span style="position:absolute;top:-2px;right:-2px;background:var(--danger);color:#fff;border-radius:50%;width:18px;height:18px;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;">${c}</span>`:''}</a>
        <a href="${url}" class="btn-ghost">Dashboard</a>
        <button onclick="Auth.logout()" class="btn-ghost">Log out</button>`;
    } else {
      d.innerHTML=`<a href="/pages/auth/login.html" class="btn-ghost">Log In</a><a href="/pages/auth/register.html" class="btn-primary">Get Started</a>`;
    }
  },
};
window.App=App;
document.addEventListener('click',e=>{if(e.target.classList.contains('modal-overlay'))e.target.classList.remove('open');});
function toggleMobileMenu(){document.getElementById('mobileMenu')?.classList.toggle('open');}
