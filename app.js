import {catalogIndex,parseList,parseCollection,compare,inventory,massEntry} from './decklist.js?v=massentry'
const cards=await (await fetch('cards.json?v=radiance')).json()
const lookupIndex=catalogIndex(cards)
const byId=new Map(cards.map(c=>[c.id,c]))
const sample='ogn-066 ogn-076 ogn-030 ogs-006 ogn-164 ogn-243 ogn-193 ogn-078 ogn-197 ogn-041 ogn-119 ogn-205 ogn-202 ogs-014 ogn-240 ogn-027 ogn-162 ogn-151 ogn-121 ogn-158'.split(' ').map(code=>cards.find(c=>c.code.startsWith(code+'-')).id)
const key='riftfolio-v1'
let db=JSON.parse(localStorage.getItem(key))||{
 sample:true,owned:Object.fromEntries(sample.map((id,i)=>[id,[3,3,2,3,2][i%5]]).reverse()),
 decks:['Ahri Control','Yasuo Tempo','Jinx Aggro'].map((name,i)=>({name,cards:Object.fromEntries([[0,3,7,10,13,17],[0,1,5,7,11,18],[2,6,9,12,15,16]][i].map(j=>[sample[j],j===0||j===7?1:2]))}))
}
const $=s=>document.querySelector(s), modal=$('dialog')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=n=>n?'<svg aria-hidden="true"><use href="assets/icons.svg#'+n+'"/></svg>':''
const btn=(action,label,n='',cls='',title='',disabled=false)=>`<button data-a="${action}" class="${cls}" ${title?'aria-label="'+title+'" title="'+title+'"':''} ${disabled?'disabled':''}>${icon(n)}${label}</button>`
function img(id){
 const card=byId.get(id)
 const src=sample.includes(id)?'art/'+id+'.jpg':card.img
 const image=`<img loading="lazy" alt="${esc(card.name)}" src="${esc(src)}">`
 return card.type==='Battlefield'?`<picture class="battlefield">${image}</picture>`:image
}
const cardCount=n=>n+' card'+(n===1?'':'s')
const sum=obj=>Object.values(obj).reduce((a,b)=>a+b,0)
let stock
const used=id=>stock.demand[id]||0
const free=id=>Math.max(0,(db.owned[id]||0)-used(id))
let page='home',deck=-1,q='',filter=0,sort='Recently added',filters={},list=false,limit=40
const tabs=['All cards','Available','In decks','Unassigned']
const small=(a,n,t,disabled)=>btn(a,'',n,'square',t,disabled)
// Keep the theme control independent of cached versions of the icon sprite.
function themeButton(night){
 const shape = night
   ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>'
   : '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/>'
 return btn('theme','<svg aria-hidden="true" viewBox="0 0 24 24">'+shape+'</svg>','','square',night?'Switch to light mode':'Switch to dark mode')
}
function nav(){
 stock=inventory(db)
 const night = document.documentElement.dataset.theme === 'dark'
 $('aside').innerHTML=`<div class="brand"><img src="blossom.svg" alt="">Riftcards${themeButton(night)}</div>
 ${btn('home','Collection','library',page==='home'?'active':'')}
 ${btn('decks','Decks','layers',page==='decks'?'active':'')}
 <section><h4>My decks ${small('new','plus','Create deck')}</h4>
 ${db.decks.map((d,i)=>btn('deck:'+i,(Object.keys(d.cards).length?img(Object.keys(d.cards)[0]):icon('box'))+'<span>'+esc(d.name)+'</span><small>'+sum(d.cards)+'</small>','',deck===i?'active':'')).join('')}
 ${btn('new','New deck','plus','sub')}</section>
 <footer>${db.sample?btn('reset','Sample collection <small>Start fresh</small>','','sample'):''}${btn('settings','Settings','settings')}</footer>`
}
function render(){
 nav()
 const d=db.decks[deck],home=page==='home',catalog=page==='catalog',shortage=page==='missing',overview=page==='decks',pick=page==='pick'
 const total=sum(db.owned),assigned=stock.assigned
 const stats=[['layers',total,'Total cards'],['box',assigned,'In decks'],['check',total-assigned,'Available']]
 $('main').innerHTML=`
 ${catalog||pick||d?btn(catalog?'home':pick?'deck:'+deck:'decks',catalog?'Collection':pick?esc(d.name):'Decks','arrow-left','back'):''}
 <header class="pageTitle"><h1>${shortage?'Missing cards':home?'Collection':overview?'Decks':pick||catalog?'Add cards':esc(d.name)}</h1>
 ${home||overview||page==='deck'?btn('missing','Missing cards ('+sum(stock.missing)+')','list','border'):''}
 ${home||catalog?btn('importCards','Import cards','upload','border'):''}
 ${home||overview?btn('importList','Import deck','upload','border'):page==='deck'&&d.target?btn('review','Check list','list','border'):''}
 ${shortage&&sum(stock.missing)?btn('exportMissing','Export missing','download','primary'):''}
 ${shortage?btn('home','Collection','arrow-left','border'):overview?btn('new','New deck','plus','primary'):catalog||pick?btn(catalog?'home':'deck:'+deck,'Done','check','primary'):(d?small('rename','pencil','Rename deck')+small('delete','trash-2','Delete deck'):'')+btn(d?'pick':'catalog','Add cards','plus','primary')}</header>
 ${home?'<div class="stats">'+stats.map(([n,v,l])=>`<div><i>${icon(n)}</i><div><b>${v}</b>${l}</div></div>`).join('')+'</div>':''}
 ${overview?'<div class="decks">'+db.decks.map((x,i)=>btn('deck:'+i,(Object.keys(x.cards).length?img(Object.keys(x.cards)[0]):icon('box'))+esc(x.name)+'<small>'+cardCount(sum(x.cards))+'</small>')).join('')+btn('new','Create deck','plus')+'</div>':`
 ${home?'<div class="tabs"></div>':'<p>'+(shortage?cardCount(sum(stock.missing))+' missing across all decks. Counts are by printing. Select a card to update ownership.':catalog?'Browse the catalog and adjust how many copies you own.':pick?'Choose any card for '+esc(d.name)+'. Missing counts include all decks.':cardCount(sum(d.cards))+' in this deck. Missing counts include all decks.')+'</p>'}
 <div class="tools"><label>${icon('search')}<input type="search" value="${esc(q)}" placeholder="Search cards..." aria-label="Search cards"></label>
 ${btn('filters','Filters'+(Object.keys(filters).length?' ('+Object.keys(filters).length+')':''),'sliders-horizontal','border')}
 <label class="sort">${icon('arrow-down-up')}<select aria-label="Sort cards">${(catalog||pick||shortage?['Name A–Z','Name Z–A','Most owned','Most available']:['Recently added','Name A–Z','Name Z–A','Most available','Most owned']).map(s=>'<option '+(sort===s?'selected':'')+'>'+s+'</option>').join('')}</select></label>
 <div class="switch">${small('grid','layout-grid','Grid view')}${small('list','list','List view')}</div></div>
 <div id="items"></div>`}`
 if(!overview){
 $('input').oninput=e=>{q=e.target.value;limit=40;results()}
 $('select').onchange=e=>{sort=e.target.value;results()}
 results()
 }
}
function step(id,i){
 const n=(i<0?db.owned:db.decks[i].cards)[id]||0
 return `<div class="step">${small('dec:'+id+':'+i,'minus','Remove copy',n<=0)}${n}${small('inc:'+id+':'+i,'plus','Add copy')}</div>`
}
function results(){
 const catalog=page==='catalog',pick=page==='pick',inDeck=page==='deck'
 const shortage=page==='missing'
 let rows=catalog||pick?cards.slice():Object.keys(shortage?stock.missing:inDeck?db.decks[deck].cards:db.owned).reverse().map(id=>byId.get(id))
 rows=rows.filter(c=>[c.name,c.code,c.set].join(' ').toLowerCase().includes(q.trim().toLowerCase())&&Object.entries(filters).every(([k,v])=>[c[k]].flat().includes(v)))
 if(page==='home'){
 const groups=[rows,rows.filter(c=>free(c.id)),rows.filter(c=>used(c.id)),rows.filter(c=>!used(c.id))]
 $('.tabs').innerHTML=tabs.map((t,i)=>btn('tab:'+i,t+' <small>'+groups[i].length+'</small>','',filter===i?'selected':'')).join('')
 rows=groups[filter]
 }
 if(sort.startsWith('Name'))rows.sort((a,b)=>a.name.localeCompare(b.name)*(sort==='Name A–Z'?1:-1))
 if(sort==='Most available')rows.sort((a,b)=>free(b.id)-free(a.id))
 if(sort==='Most owned')rows.sort((a,b)=>(db.owned[b.id]||0)-(db.owned[a.id]||0))
 $('.switch').children[+list].className='square active'
 $('#items').innerHTML='<div class="'+(list?'list':'grid')+'">'+rows.slice(0,limit).map(c=>{
 const id=c.id,n=free(id)
 return `<article>${btn('card:'+id,img(id)+'<span>'+esc(c.name)+'</span>','','card',esc(c.name))}
 ${catalog||pick||shortage||list?'<small>'+esc(c.code.toUpperCase())+'</small>':''}
 ${list&&!catalog?'<div class="assignments">'+(db.decks.filter(d=>d.cards[id]).map(d=>esc(d.name)+' × '+d.cards[id]).join('<br>')||'Unassigned')+'</div>':''}
 ${catalog||pick||inDeck?step(id,deck):''}
 ${catalog?'':`<div class="counts"><span>${db.owned[id]||0} owned</span><em class="${stock.missing[id]?'missing':n?'':'full'}">${stock.missing[id]?stock.missing[id]+' missing':n?n+' available':used(id)?'All in decks':'0 available'}</em></div>`}
 </article>`
 }).join('')+'</div>'+(rows.length>limit?btn('more','Show more','','border more'):'')+(shortage&&!sum(stock.missing)?'<center>All deck requests are covered.</center>':rows.length?'':'<center>No matching cards'+(q||Object.keys(filters).length||filter?btn('clear','Clear filters'):inDeck?btn('pick','Add cards','plus'):btn('catalog','Add to collection','plus'))+'</center>')
}
function openBox(title,body){
 modal.innerHTML='<header><h2>'+esc(title)+'</h2>'+small('close','x','Close')+'</header>'+body
 if(!modal.open)modal.showModal()
}
function detail(id){
 const c=byId.get(id)
 openBox(c.name,`<p>${esc(c.set)} · ${esc(c.code.toUpperCase())} · ${c.type}</p><div class="detail">${img(id)}<div><div class="row">Owned ${step(id,-1)}</div><p>${free(id)} available · ${used(id)} requested · ${stock.missing[id]||0} missing</p><h4>Deck assignments</h4>${db.decks.map((d,i)=>'<div class="row">'+esc(d.name)+step(id,i)+'</div>').join('')}${btn('new:'+id,'New deck','plus','sub')}</div></div>`)
}
function importList(collection=false){
 openBox(collection?'Import cards':'Import deck list',`<div id="importer">
 ${collection?'':'<input id="deckName" placeholder="Deck name" aria-label="Deck name" maxlength="48">'}
 <p>Paste one card per line or load a text file. ${collection?'Quantities add to what you own. Use a card code to specify a printing.':'All sections count toward the total, including the sideboard.'}</p>
 <textarea aria-label="${collection?'Card list':'Deck list'}" placeholder="3 Ahri - Alluring&#10;2x Yasuo - Remorseful&#10;1 OGN-030"></textarea>
 <input type="file" accept=".txt,text/plain" hidden>
 <div class="row">${btn('loadList','Load .txt','upload')}${btn('preview',collection?'Preview import':'Check availability','check','primary')}</div>
 <div id="report"></div></div>`)
 const file=$('#importer input[type=file]')
 file.onchange=async()=>{
  if(!file.files.length)return
  $('textarea').value=await file.files[0].text()
  if(!collection&&!$('#deckName').value)$('#deckName').value=file.files[0].name.replace(/\.txt$/i,'')
  preview()
 }
 $('textarea').oninput=()=>$('#report').replaceChildren()
}
function report(target,current){
 const {rows,planned}=compare(target,db,lookupIndex,byId,current)
 const keys=[...(current?['assigned']:[]),'available','busy','missing']
 const labels={assigned:'In deck',available:'Available',busy:'Other decks',missing:'Missing'}
 return `<p>Matching all printings by name. Counts show how to cover the ${sum(target)} requested copies.</p>
 <table><thead><tr><th>Card</th>${keys.map(k=>'<th>'+labels[k]+'</th>').join('')}</tr></thead>
 <tbody>${rows.map(r=>`<tr><td>${r.qty} × ${esc(r.name)}${r.sources.length?'<small>Held by '+r.sources.map(s=>esc(s.name)+' × '+s.n).join(', ')+'</small>':''}</td>${keys.map(k=>'<td class="'+k+'">'+(r[k]||'–')+'</td>').join('')}</tr>`).join('')}</tbody>
 <tfoot><tr><th>Total</th>${keys.map(k=>'<th class="'+k+'">'+rows.reduce((n,r)=>n+r[k],0)+'</th>').join('')}</tr></tfoot></table>
 <p>The deck includes every requested copy. Cards in other decks also count toward the combined shortage.</p>
 ${btn(current?'fill':'createList',current?'Add remaining ('+sum(planned)+')':'Create deck with '+cardCount(sum(planned)),'plus','primary','',!!current&&!sum(planned))}`
}
function collectionPreview(rows){
 const reportBox=$('#report')
 const choices=rows.map(({options,qty},i)=>{
  if(options.length===1)return ''
  const name=esc(options[0].name)
  return `<p>${qty} × ${name}</p><select aria-label="Printing for ${name}" data-row="${i}">
   ${options.map(c=>`<option value="${c.id}">${esc(c.code.toUpperCase())} · ${esc(c.set)} · ${db.owned[c.id]||0} owned</option>`).join('')}
   </select>`
 }).join('')
 reportBox.innerHTML=(choices?'<p>Review the selected printings for these cards.</p>'+choices:'')+'<div id="changes"></div>'
 function update(){
  const additions={}
  rows.forEach(({options,qty},i)=>{
   const id=reportBox.querySelector('[data-row="'+i+'"]')?.value || options[0].id
   additions[id]=(additions[id]||0)+qty
  })
  const count=sum(additions)
  $('#changes').innerHTML=`<p>Adding ${cardCount(count)} to your collection. Deck assignments stay the same.</p>
   <table><thead><tr><th>Card</th><th>Owned</th><th>Adding</th><th>After</th></tr></thead><tbody>
   ${Object.entries(additions).map(([id,n])=>{
    const c=byId.get(id), owned=db.owned[id]||0
    return `<tr><td>${esc(c.name)}<small>${esc(c.code.toUpperCase())}</small></td><td>${owned}</td><td class="available">+${n}</td><td>${owned+n}</td></tr>`
   }).join('')}</tbody></table>
   <p>Collection total after import: ${sum(db.owned)+count}</p>
   ${btn('confirmCards','Add '+cardCount(count),'plus','primary')}`
  $('#changes button').onclick=()=>{
   for(const [id,n] of Object.entries(additions))db.owned[id]=(db.owned[id]||0)+n
   save()
   go('home')
  }
 }
 reportBox.querySelectorAll('select').forEach(el=>el.onchange=update)
 update()
}
function preview(){
 const text=$('textarea').value
 const {target,rows,errors}=$('#deckName')?parseList(text,lookupIndex):parseCollection(text,cards)
 if(errors.length)$('#report').innerHTML='<p role="alert">Fix these lines before importing.</p>'+errors.map(esc).join('<br>')
 else if(rows?.length)collectionPreview(rows)
 else $('#report').innerHTML=target&&sum(target)?report(target):'<p>Enter at least one card.</p>'
 $('#report').scrollIntoView({block:'start'})
}

function go(p,i=-1){
 page=p;deck=i;q='';filters={};sort=['catalog','pick','missing'].includes(p)?'Name A–Z':'Recently added';filter=0;limit=40;modal.close();render();window.scrollTo(0,0)
}
function save(){localStorage.setItem(key,JSON.stringify(db))}
document.onclick=e=>{
 const button=e.target.closest('button')
 if(!button)return
 const [a,id,index]=button.dataset.a.split(':')
 const d=db.decks[deck]
 switch(a){
 case 'importCards':return importList(true)
 case 'importList':return importList()
 case 'loadList':return $('#importer input[type=file]').click()
 case 'preview':return preview()
 case 'review':return openBox(d.name,report(d.target,d))
 case 'createList':{
 const name=$('#deckName').value.trim()
 if(!name||db.decks.some(x=>x.name===name)){alert('Enter a unique deck name.');$('#deckName').focus();return}
 const {target,errors}=parseList($('textarea').value,lookupIndex)
 if(errors.length||!sum(target))return preview()
 db.decks.push({name,target,cards:compare(target,db,lookupIndex,byId).planned})
 save();return go('deck',db.decks.length-1)}
 case 'fill':{
 const {planned}=compare(d.target,db,lookupIndex,byId,d)
 for(const [id,n] of Object.entries(planned))d.cards[id]=(d.cards[id]||0)+n
 save();return go('deck',deck)}
 case 'theme':{
 const root=document.documentElement
 root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
 localStorage.setItem('riftfolio-theme',root.dataset.theme)
 nav()
 $('[data-a=theme]').focus({preventScroll:true})
 return}
 case 'exportMissing':{
 const {text,links}=massEntry(stock.missing,byId)
 openBox('Export missing cards',`<p>All ${cardCount(sum(stock.missing))} missing across all decks. Check printings and any unmatched names on TCGplayer.</p>
 <textarea readonly aria-label="Missing cards for TCGplayer" rows="8">${esc(text)}</textarea>
 <div class="exportActions">${btn('copyMissing','Copy list','','primary')}
 ${links.map((url,i)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">TCGplayer Mass Entry${links.length>1?' ('+(i+1)+' of '+links.length+')':''} ↗</a>`).join('')}</div>
 <p role="status">${links.length>1?'Open each link to cover the full list, or copy everything at once.':''}</p>`)
 return}
 case 'copyMissing':{
 const field=modal.querySelector('textarea')
 const status=modal.querySelector('[role=status]')
 field.select()
 Promise.resolve().then(()=>navigator.clipboard.writeText(field.value)).then(
   ()=>status.textContent='List copied.',
   ()=>status.textContent='List selected. Press Ctrl+C or ⌘C to copy.')
 return}
 case 'close':return modal.close()
 case 'missing':case 'home':case 'catalog':case 'decks':return go(a)
 case 'deck':return go(a,+id)
 case 'pick':return go(a,deck)
 case 'tab':filter=+id;limit=40;return results()
 case 'grid':case 'list':list=a==='list';return render()
 case 'more':limit+=40;return results()
 case 'clear':q='';filters={};filter=0;return render()
 case 'card':return detail(id)
 case 'inc':case 'dec':{
 const i=+index,obj=i<0?db.owned:db.decks[i].cards
 const n=(obj[id]||0)+(a==='inc'?1:-1)
 if(n<0)return
 if(n)obj[id]=n
 else delete obj[id]
 save()
 if(page==='home'||page==='deck'||page==='missing')render()
 else {nav();results()}
 if(modal.open)detail(id)
 return}
 case 'filters':
 openBox('Filters',['domain','type','set'].map(k=>'<p>'+k.toUpperCase()+'</p><select id="'+k+'"><option value="">All</option>'+[...new Set(cards.flatMap(c=>c[k]))].sort().map(v=>'<option '+(filters[k]===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>').join('')+'<header>'+btn('resetFilters','Reset')+btn('apply','Apply filters','','primary')+'</header>')
 return
 case 'apply':case 'resetFilters':
 filters={}
 if(a==='apply')modal.querySelectorAll('select').forEach(s=>{if(s.value)filters[s.id]=s.value})
 modal.close();limit=40;return render()
 case 'new':case 'rename':
 openBox(a==='new'?'New deck':'Rename deck','<form><input required maxlength="48" placeholder="Deck name" value="'+(a==='rename'?esc(d.name):'')+'">'+btn('submit',a==='new'?'Create':'Save','','primary')+'</form>')
 $('form input').focus()
 $('form').onsubmit=ev=>{
 ev.preventDefault()
 const name=$('form input').value.trim()
 if(!name||db.decks.some(x=>x.name===name&&(a==='new'||x!==d)))return alert('Enter a unique deck name.')
 if(a==='rename')d.name=name
 else db.decks.push({name,cards:{}})
 save()
 if(id){nav();detail(id)}else go(a==='rename'?'deck':'pick',a==='rename'?deck:db.decks.length-1)
 };return
 case 'delete':
 if(confirm('Delete this deck and release its cards?')){db.decks.splice(deck,1);save();go('decks')}return
 case 'reset':
 if(confirm('Clear the entire sample collection, including any changes you made?')){db={owned:{},decks:[]};save();go('home')}return
 case 'settings':
 openBox('Settings','<p>Your collection is stored in this browser. Export a backup before clearing browser data.</p>'+btn('export','Export backup','download')+btn('import','Restore backup','upload')+'<input hidden type="file" accept=".json"><p>Card data from Riftcodex and the Riftbound card gallery. Artwork © Riot Games. Unofficial fan project.</p>');return
 case 'export':{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));link.download='riftcards.json';link.click();return}
 case 'import':{
 const file=$('dialog input')
 file.onchange=async()=>{
 try{
 const data=JSON.parse(await file.files[0].text())
 const valid=obj=>obj?.constructor===Object&&Object.entries(obj).every(([id,n])=>byId.has(id)&&Number.isSafeInteger(n)&&n>0)
 if(!valid(data.owned)||!Array.isArray(data.decks)||!data.decks.every(x=>typeof x.name==='string'&&(!x.target||valid(x.target))&&valid(x.cards)))throw Error()
 if(confirm('Replace your collection with this backup?')){db=data;save();go('home')}
 }catch{alert('Unable to restore this backup.')}
 };file.click();return}
 }
}
render()
