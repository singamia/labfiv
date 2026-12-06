{
const KEY='labfiv.v2';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ds(new Date());
const pd=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const br=s=>{if(!s)return '—';const [y,m,d]=String(s).split('-');return d+'/'+m+'/'+y};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
const nf=n=>Number(n||0).toLocaleString('pt-BR');
const nf1=n=>Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
const brl=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=v=>v===''||v==null?null:Number(v);
const sum=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);
const pl=(n,a,b)=>nf(n)+' '+(n===1?a:b);
const IC={
plus:'<svg class="i" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg>',
edit:'<svg class="i" viewBox="0 0 16 16"><path d="M10.5 2.5l3 3L6 13H3v-3z"/></svg>',
del:'<svg class="i" viewBox="0 0 16 16"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/></svg>',
chev:'<svg class="i" viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg>',
copy:'<svg class="i" viewBox="0 0 16 16"><rect x="5" y="5" width="8" height="8" rx="1.5"/><path d="M3 10V3h7"/></svg>',
dl:'<svg class="i" viewBox="0 0 16 16"><path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M3 13h10"/></svg>',
up:'<svg class="i" viewBox="0 0 16 16"><path d="M8 11V3M4.5 6.5 8 3l3.5 3.5M3 13h10"/></svg>',
snow:'<svg class="i" viewBox="0 0 16 16"><path d="M8 1.5v13M2.4 4.8l11.2 6.4M2.4 11.2l11.2-6.4M6 2.5 8 4l2-1.5M6 13.5 8 12l2 1.5"/></svg>',
te:'<svg class="i" viewBox="0 0 16 16"><path d="M2 14 9 7M8 3l5 5M9.5 1.5l5 5-2 2-5-5z"/></svg>',
gear:'<svg class="i" viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg>',
print:'<svg class="i" viewBox="0 0 16 16"><path d="M4.5 6V2h7v4M4.5 12H2.5V6h11v6h-2M4.5 9.5h7V14h-7z"/></svg>',
db:'<svg class="i" viewBox="0 0 16 16"><ellipse cx="8" cy="3.5" rx="5" ry="2"/><path d="M3 3.5v9c0 1.1 2.2 2 5 2s5-.9 5-2v-9M3 8c0 1.1 2.2 2 5 2s5-.9 5-2"/></svg>'};
const TI={
serv:'<path d="M9 4h14l4 4v20H9z M23 4v4h4 M13 14h10M13 19h10M13 24h6"/>',
te:'<path d="M5 27 19 13M17 7l8 8M20 4l8 8-4 4-8-8z"/>',
diag:'<path d="M12 4h8M13 4v9L6 26a2 2 0 0 0 2 3h16a2 2 0 0 0 2-3l-7-13V4M9 20h14"/>',
prot:'<rect x="6" y="6" width="20" height="21" rx="2"/><path d="M6 12h20M11 3v6M21 3v6M11 18h3M11 22h7"/>',
emb:'<path d="M16 3v26M5 9.5l22 13M5 22.5l22-13"/>',
sem:'<path d="M10 4h12M12 4v20a4 4 0 0 0 8 0V4M12 14h8"/>',
fat:'<rect x="4" y="7" width="24" height="18" rx="2"/><path d="M4 12h24M9 19h6"/>',
dash:'<path d="M5 27V15M12 27V5M19 27v-9M26 27V10"/>',
rel:'<path d="M7 4h12l6 6v18H7z M11 16h10M11 21h10M11 11h4"/>',
cli:'<circle cx="16" cy="11" r="5"/><path d="M6 27c1-6 5-9 10-9s9 3 10 9"/>',
doa:'<path d="M9.5 11.2C7 9.8 4.3 9.9 2.8 11.1c1.3 2.1 3.9 3 6.7 2.4"/><path d="M22.5 11.2c2.5-1.4 5.2-1.3 6.7-.1-1.3 2.1-3.9 3-6.7 2.4"/><path d="M9.5 18.8V10.5C9.5 7.2 12.4 5 16 5s6.5 2.2 6.5 5.5v8.3"/><ellipse cx="16" cy="23" rx="6.6" ry="4.6"/><circle cx="13.3" cy="23.3" r=".9"/><circle cx="18.7" cy="23.3" r=".9"/><circle cx="12.6" cy="13.6" r=".55"/><circle cx="19.4" cy="13.6" r=".55"/><text x="33.5" y="21.5" style="fill:var(--brt);stroke:none;font:700 12.5px Arial,Helvetica,sans-serif">P.O</text>',
rec:'<path d="M9.5 11.2C7 9.8 4.3 9.9 2.8 11.1c1.3 2.1 3.9 3 6.7 2.4"/><path d="M22.5 11.2c2.5-1.4 5.2-1.3 6.7-.1-1.3 2.1-3.9 3-6.7 2.4"/><path d="M9.5 18.8V10.5C9.5 7.2 12.4 5 16 5s6.5 2.2 6.5 5.5v8.3"/><ellipse cx="16" cy="23" rx="6.6" ry="4.6"/><circle cx="13.3" cy="23.3" r=".9"/><circle cx="18.7" cy="23.3" r=".9"/><circle cx="12.6" cy="13.6" r=".55"/><circle cx="19.4" cy="13.6" r=".55"/>',
tou:'<path d="M9.6 8.4C6.4 8 4 5.9 3.3 2.6c2.1 1.9 4.4 2.8 7.4 3"/><path d="M22.4 8.4c3.2-.4 5.6-2.5 6.3-5.8-2.1 1.9-4.4 2.8-7.4 3"/><path d="M9.2 11.9C6.9 10.9 4.6 11.1 3.4 12.2c1.2 1.8 3.4 2.5 5.8 2"/><path d="M22.8 11.9c2.3-1 4.6-.8 5.8.3-1.2 1.8-3.4 2.5-5.8 2"/><path d="M9.2 18.6V10.4C9.2 7.5 12.2 5.6 16 5.6s6.8 1.9 6.8 4.8v8.2"/><path d="M13.2 7c.9 1 1.9 1.4 2.8 1.4s1.9-.4 2.8-1.4"/><ellipse cx="16" cy="22.4" rx="7.2" ry="4.6"/><circle cx="13" cy="22.4" r=".9"/><circle cx="19" cy="22.4" r=".9"/><circle cx="16" cy="27.6" r="2.2"/><circle cx="12.5" cy="13.4" r=".55"/><circle cx="19.5" cy="13.4" r=".55"/>',
eq:'<circle cx="11" cy="11" r="4"/><circle cx="22" cy="12" r="3"/><path d="M3 26c1-5 4-7 8-7s7 2 8 7M18 20c1-1 2.5-1.5 4-1.5 3 0 5 2 6 6"/>',
loc:'<path d="M16 29s9-8 9-15a9 9 0 0 0-18 0c0 7 9 15 9 15z"/><circle cx="16" cy="14" r="3"/>',
cen:'<path d="M5 27V11l11-6 11 6v16M5 27h22M10 27v-8h5v8M19 15h4M19 20h4M10 14h5"/>',
cloud:'<path d="M9 25h15a6 6 0 0 0 1-11.9A8.5 8.5 0 0 0 8.6 12 6.6 6.6 0 0 0 9 25z"/>',
bkp:'<ellipse cx="16" cy="8" rx="10" ry="4"/><path d="M6 8v16c0 2.2 4.5 4 10 4s10-1.8 10-4V8M6 16c0 2.2 4.5 4 10 4s10-1.8 10-4"/>'};

