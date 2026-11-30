'use strict';
const $=s=>document.querySelector(s);
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const ORDER=['Fruits & légumes','Produits laitiers & œufs','Viandes & poissons','Boulangerie','Épicerie','Boissons','Surgelés','Hygiène & maison','Autres'];
const CATS=[['Surgelés','surgel|glace|pizza|frites?\\b|nuggets?|sorbet'],
['Hygiène & maison','savon|shampo|dentifrice|brosse|papier|essuie|lessive|vaisselle|eponge|poubelle|mouchoir|deodorant|gel douche|couches?|nettoyant|javel|adoucissant|coton|rasoir|sopalin|produit'],
['Boissons','eau\\b|jus|soda|coca|biere|vin\\b|the\\b|sirop|limonade|cidre|whisky|rhum|boisson|tisane'],
['Boulangerie','pain|baguette|croissant|brioche|biscotte|viennoiserie|tarte|gateau'],
['Viandes & poissons','poulet|boeuf|steak|porc|jambon|saucisse|lardon|dinde|veau|agneau|poisson|saumon|thon|cabillaud|crevette|merlu|viande|bacon|roti|escalope|hache'],
['Produits laitiers & œufs','laits?\\b|yaourt|yogourt|fromage|beurre|creme|oeuf|emmental|gruyere|mozzarella|camembert|comte|parmesan|chevre|faisselle'],
['Fruits & légumes','pomme|poire|banane|orange|citron|fraise|framboise|raisin|kiwi|melon|pasteque|peche|cerise|abricot|tomate|carotte|salade|laitue|courgette|aubergine|poivron|oignon|ail\\b|echalote|patate|champignon|concombre|haricot|poireau|chou|epinard|brocoli|avocat|radis|celeri|persil|basilic|fruit|legume'],
['Épicerie','pates|riz\\b|farine|sucre|sel\\b|huile|vinaigre|conserve|cafe|chocolat|cereale|biscuit|confiture|miel|sauce|moutarde|ketchup|epice|poivre|lentille|pois chiche|semoule|ble\\b|compote|chips|bonbon|mayonnaise|olive|noix|amande|muesli']
].map(([n,r])=>[n,new RegExp('\\b(?:'+r+')')]);
const catOf=n=>{const s=N(n);for(const [c,r] of CATS)if(r.test(s))return c;return 'Autres'};
const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}};
let cur=J('lc_cur',[]),lists=J('lc_lists',[]);
const persist=()=>{try{localStorage.setItem('lc_cur',JSON.stringify(cur));localStorage.setItem('lc_lists',JSON.stringify(lists))}catch{}};
const uid=()=>Math.random().toString(36).slice(2,9);
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('s');setTimeout(()=>t.classList.remove('s'),2800)};

/* ---- Analyse d'un article : quantité + unité + nom ---- */
const W={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12};
const UNIT=/^(kilos?|kg|grammes?|g|litres?|l|cl|ml|paquets?|bo[iî]tes?|bouteilles?|pots?|sachets?|barquettes?|packs?|sacs?|tranches?|douzaines?)\b\s*/i;
const normU=u=>{u=u.toLowerCase();return /^kilo/.test(u)?'kg':/^gramme/.test(u)?'g':/^litre/.test(u)?'l':u};
function parse(t){
  t=(t||'').trim().replace(/^[-•*☐✔]\s*/,'');if(!t)return null;
  let q=1,u='';
  const m=t.match(/^(\d+(?:[.,]\d+)?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze)\s*(?:x\s*)?(\S.*)$/i);
  if(m){q=W[m[1].toLowerCase()]||parseFloat(m[1].replace(',','.'));t=m[2];
    const um=t.match(UNIT);if(um&&t.length>um[0].length){u=normU(um[1]);t=t.slice(um[0].length)}
    t=t.replace(/^(?:de |d'|du |des )/i,'')}
  t=t.trim();if(!t)return null;
  return{q,u,n:t.charAt(0).toUpperCase()+t.slice(1)};
}
const qs=i=>String(i.q).replace('.',',')+(i.u?' '+i.u:'');
const fl=i=>qs(i)+' '+(i.u?(/^[aeiouhy]/.test(N(i.n))?"d'":'de '):'')+i.n;

/* ---- Liste courante ---- */
function add(t,voice){
  const cmd=N(t).replace(/[^a-z' ]/g,'').trim();
  if(/^(valider|terminer|termine|fin|c'est tout|valider la liste|enregistrer)$/.test(cmd))return openSave();
  t.split(voice?/[,;\n]|\bpuis\b|\bensuite\b|\bet\b/i:/[,;\n]/).forEach(s=>{
    const p=parse(s);if(!p)return;
    const x=cur.find(i=>N(i.n)===N(p.n)&&i.u===p.u);
    if(x){x.q=+(x.q+p.q).toFixed(2);x.ok=false}else cur.push({id:uid(),...p,c:catOf(p.n),ok:false});
  });render();
}
function render(){
  const g={};cur.forEach(i=>(g[i.c]=g[i.c]||[]).push(i));
  $('#cnt').textContent=cur.length?`${cur.length} article(s) — ${cur.filter(i=>!i.ok).length} à valider`:'Liste vide : ajoutez des articles.';
  $('#list').innerHTML=ORDER.filter(c=>g[c]).map(c=>`<h3>${E(c)}</h3>`+g[c].map(i=>
    `<div class="it ${i.ok?'ok':''}" data-id="${i.id}"><button data-a="v" title="Valider">${i.ok?'✔':'○'}</button><span class="t"><b>${E(qs(i))}</b> ${E(i.n)}</span><select data-a="c">${ORDER.map(o=>`<option${o===i.c?' selected':''}>${E(o)}</option>`).join('')}</select><button data-a="e" title="Corriger">✎</button><button data-a="d" title="Supprimer">🗑</button></div>`).join('')).join('');
  persist();
}
$('#list').addEventListener('click',e=>{
  const b=e.target.closest('button[data-a]');if(!b)return;
  const id=b.closest('.it').dataset.id,i=cur.find(x=>x.id===id);if(!i)return;
  if(b.dataset.a==='v')i.ok=!i.ok;
  if(b.dataset.a==='d')cur=cur.filter(x=>x!==i);
  if(b.dataset.a==='e'){const p=parse(prompt('Corriger l’article :',fl(i)));if(p){Object.assign(i,p,{c:catOf(p.n)})}}
  render();
});
$('#list').addEventListener('change',e=>{if(e.target.dataset.a!=='c')return;
  const i=cur.find(x=>x.id===e.target.closest('.it').dataset.id);if(i){i.c=e.target.value;render()}});
$('#f').addEventListener('submit',e=>{e.preventDefault();const v=$('#in').value;$('#in').value='';if(v.trim())add(v,false)});
$('#clr').onclick=()=>{if(cur.length&&confirm('Vider la liste courante ?')){cur=[];render()}};
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;
  const lines=(await f.text()).split(/\r?\n/).filter(l=>l.trim()&&!/^(liste|date)\s*:/i.test(l.trim())&&!/:\s*$/.test(l.trim()));
  add(lines.join('\n'),false);toast(lines.length+' ligne(s) importée(s)');e.target.value=''};

/* ---- Micro ---- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function listen(btn,cb){
  if(!SR)return toast('Micro non pris en charge par ce navigateur');
  const r=new SR();r.lang='fr-FR';r.interimResults=false;btn.classList.add('on');
  r.onresult=e=>cb(e.results[0][0].transcript);
  r.onend=()=>btn.classList.remove('on');r.onerror=e=>toast('Micro : '+e.error);r.start();
}
$('#mic').onclick=e=>listen(e.currentTarget,t=>add(t,true));
$('#qmic').onclick=e=>listen(e.currentTarget,t=>{$('#q').value=t.replace(/[.!?]$/,'');renderLists()});
$('#nmic').onclick=e=>listen(e.currentTarget,t=>{$('#nm').value=t.replace(/[.!?]$/,'')});

/* ---- Validation + enregistrement ---- */
function openSave(){
  if(!cur.length)return toast('La liste est vide');
  cur.forEach(i=>i.ok=true);render();
  $('#nm').value='Courses '+new Date().toLocaleDateString('fr-FR');$('#dlg').showModal();
}
$('#val').onclick=openSave;$('#no').onclick=()=>$('#dlg').close();
const toText=l=>`LISTE : ${l.name}\nDate : ${new Date(l.date).toLocaleString('fr-FR')}\n\n`+
  ORDER.filter(c=>l.items.some(i=>i.c===c)).map(c=>c+' :\n'+l.items.filter(i=>i.c===c).map(i=>'- '+fl(i)).join('\n')).join('\n\n')+'\n';
async function saveFile(l){
  const text=toText(l),name=l.name.replace(/[\\/:*?"<>|]+/g,'_')+'.txt';
  if(window.showSaveFilePicker){
    try{const h=await showSaveFilePicker({suggestedName:name,startIn:'documents',types:[{description:'Texte',accept:{'text/plain':['.txt']}}]});
      const w=await h.createWritable();await w.write(text);await w.close();return toast('Liste enregistrée')}
    catch(e){if(e.name==='AbortError')return toast('Fichier non enregistré (liste gardée dans l’app)')}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Liste téléchargée (Téléchargements)');
}
$('#ok').onclick=async()=>{
  const name=$('#nm').value.trim()||'Courses '+new Date().toLocaleDateString('fr-FR');
  const l={id:uid(),name,date:new Date().toISOString(),items:cur.map(({n,q,u,c})=>({n,q,u,c}))};
  lists.unshift(l);cur=[];render();$('#dlg').close();await saveFile(l);
};

/* ---- Recherche dans les listes ---- */
function renderLists(){
  const q=N($('#q').value.trim());const hl=(s,m)=>m?`<mark>${E(s)}</mark>`:E(s);
  const out=lists.map(l=>{
    const nm=q&&N(l.name).includes(q),hits=q?l.items.filter(i=>N(i.n).includes(q)):[];
    if(q&&!nm&&!hits.length)return'';
    return`<details data-id="${l.id}"${q?' open':''}><summary>${hl(l.name,nm)} — ${new Date(l.date).toLocaleDateString('fr-FR')} (${l.items.length})</summary><ul>${
      l.items.map(i=>`<li>${hl(fl(i),hits.includes(i))} <small>· ${E(i.c)}</small></li>`).join('')}</ul>
      <div class="row"><button data-a="o">Rouvrir</button><button data-a="t">Télécharger</button><button data-a="x">Supprimer</button></div></details>`}).join('');
  $('#res').innerHTML=out||`<p class="hint">${lists.length?'Aucun résultat.':'Aucune liste enregistrée.'}</p>`;
}
$('#q').oninput=renderLists;
$('#res').addEventListener('click',e=>{
  const b=e.target.closest('button[data-a]');if(!b)return;
  const l=lists.find(x=>x.id===b.closest('details').dataset.id);if(!l)return;
  if(b.dataset.a==='t')saveFile(l);
  if(b.dataset.a==='x'&&confirm('Supprimer « '+l.name+' » ?')){lists=lists.filter(x=>x!==l);persist();renderLists()}
  if(b.dataset.a==='o'&&(!cur.length||confirm('Remplacer la liste courante ?'))){
    cur=l.items.map(i=>({...i,id:uid(),ok:true}));render();tab('cur')}
});

/* ---- Onglets + service worker ---- */
function tab(t){document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
  $('#cur').hidden=t!=='cur';$('#sav').hidden=t!=='sav';if(t==='sav')renderLists()}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
if('serviceWorker'in navigator){
  const had=!!navigator.serviceWorker.controller;let rl=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl){rl=true;location.reload()}});
  navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{});
}
render();
