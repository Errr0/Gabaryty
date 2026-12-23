'use strict';
const $=id=>document.getElementById(id);
const {sizeValue,keyOf}=ApiloRules;
let rules=[], editing=null, page=0;
const perPage=60;
function status(msg){$('status').textContent=msg;}
const storage=async patch=>chrome.storage.local.set(patch);
function updateQtyMin(){ $('qty').min=$('op').value==='>'?0:1; }
function reset(){
  editing=null;$('rule').reset();updateQtyMin();$('save').textContent='Dodaj';$('cancel').hidden=true;
}
function render(){
  const target=$('rows');
  target.replaceChildren();
  const filter=$('filter').value.trim().toLocaleLowerCase('pl');
  const filtered=rules.filter(r=>(!$('pending').checked||!r.size)
    && (r.key+' '+(r.name||'')).toLocaleLowerCase('pl').includes(filter));
  const pages=Math.max(1,Math.ceil(filtered.length/perPage));
  page=Math.min(page,pages-1);
  $('count').textContent=filtered.length+' z '+rules.length+' pozycji · strona '+(page+1)+' z '+pages;
  $('prev').disabled=page===0;
  $('next').disabled=page+1>=pages;
  for(const entry of filtered.slice(page*perPage,(page+1)*perPage)){
    const {type,key,qty,size,name,hint,op='='}=entry;
    const tr=target.insertRow();
    tr.insertCell().textContent=type;
    const item=tr.insertCell();item.className='product';
    const title=document.createElement('span');title.className='product-name';title.textContent=name||key;item.append(title);
    if(name&&name!==key){const code=document.createElement('small');code.className='product-code';code.textContent=key;item.append(code);}
    if(hint){
      const detail=document.createElement('details');detail.className='row-note';
      const summary=document.createElement('summary');summary.textContent='Uwagi';
      const body=document.createElement('p');body.textContent=hint;
      detail.append(summary,body);item.append(detail);
    }
    const number=tr.insertCell();number.className='qty-value';number.textContent=op+' '+qty;
    const letter=tr.insertCell();letter.className='size-value';letter.textContent=size||'—';
    const actions=tr.insertCell();
    const buttonGroup=document.createElement('div');buttonGroup.className='row-actions';actions.append(buttonGroup);
    const id=keyOf(type,key,qty,op);
    const edit=document.createElement('button');edit.textContent='Edytuj';edit.className='quiet';
    edit.onclick=()=>{editing=id;$('type').value=type;$('key').value=key;$('op').value=op;updateQtyMin();$('qty').value=qty;$('size').value=size;$('save').textContent='Zapisz';$('cancel').hidden=false;$('key').focus();};
    const del=document.createElement('button');del.textContent='Usuń';del.className='quiet delete';
    del.onclick=async()=>{if(!confirm('Usunąć regułę dla '+key+'?'))return;
      await storage({rules:rules.filter(r=>keyOf(r.type,r.key,r.qty,r.op)!==id)});if(editing===id)reset();status('Usunięto regułę.');};
    buttonGroup.append(edit,del);
  }
  if(!target.rows.length){const td=target.insertRow().insertCell();td.colSpan=5;td.className='empty-state';td.textContent='Brak pasujących reguł.';}
}
function validate(r){
  const type=r.type;
  const key=String(r.key??'').trim();
  const qty=Number(r.qty);
  const op=r.op===undefined?'=':String(r.op).trim();
  const size=String(r.size??'').trim().toUpperCase();
  if(!['SKU','EAN','Nazwa'].includes(type)||!key||key.length>400||!['>','=','<'].includes(op)||!Number.isInteger(qty)||qty<(op==='>'?0:1)||qty>9999||(size&&!Object.hasOwn(sizeValue,size)))throw Error('Nieprawidłowa reguła (typ, klucz, liczba sztuk lub gabaryt).');
  const name=typeof r.name==='string'?r.name.trim().slice(0,600):'';
  const hint=typeof r.hint==='string'?r.hint.trim().slice(0,300):'';
  return {type,key,qty,op,size,...(name?{name}:{}),...(hint?{hint}:{})};
}
$('rule').onsubmit=async e=>{
  e.preventDefault();
  try{
    const existing=rules.find(x=>keyOf(x.type,x.key,x.qty,x.op)===editing);
    const r=validate({...existing,type:$('type').value,key:$('key').value,qty:$('qty').value,op:$('op').value,size:$('size').value});
    const id=keyOf(r.type,r.key,r.qty,r.op);
    if(rules.some(x=>keyOf(x.type,x.key,x.qty,x.op)===id&&id!==editing))return status('Taka reguła już jest. Użyj przycisku Edytuj.');
    await storage({rules:[...rules.filter(x=>keyOf(x.type,x.key,x.qty,x.op)!==editing),r]});
    reset();status('Zapisano regułę.');
  }catch(err){status(err.message);}
};
$('cancel').onclick=reset;$('op').onchange=updateQtyMin;
$('filter').oninput=$('pending').onchange=()=>{page=0;render();};
$('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
$('enabled').onchange=async()=>{try{await storage({enabled:$('enabled').checked});}catch(err){status(err.message);}};
$('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(rules,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='apilo-gabaryty.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('export-sellasist').onclick=()=>{
  const result=ApiloSellasist.build(rules);
  const omitted=[];
  if(result.missing)omitted.push(result.missing+' EAN bez gabarytu dla 1 szt.');
  if(result.conflicts)omitted.push(result.conflicts+' sprzecznych EAN');
  if(result.invalid)omitted.push(result.invalid+' niepoprawnych kodów');
  if(result.nonEAN)omitted.push(result.nonEAN+' reguł innych niż EAN');
  const details=omitted.length?' Pominięto: '+omitted.join(', ')+'.':'';
  if(!result.exported)return status('Brak EAN do eksportu Sellasist.'+details);
  const url=URL.createObjectURL(new Blob([result.csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='sellasist-gabaryty.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  status('Sellasist: wyeksportowano '+result.exported+' EAN (1 szt.).'+details);
};
function csv(raw){
  const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const header=lines.shift()?.trim().toLowerCase();
  const sep=header?.includes(';')?';':',';
  const base=['typ','klucz','sztuki','gabaryt'].join(sep);
  const withOp=header===base+sep+'operator';
  if(header!==base&&!withOp)throw Error('Nagłówek CSV: typ;klucz;sztuki;gabaryt[;operator]');
  return lines.filter(l=>l.trim()).map((line,i)=>{
    const re=new RegExp('(?:^|'+sep+')(?:"((?:[^"]|"")*)"|([^'+sep+'"]*))','y');
    const parts=[];
    for(let p=0;p<=line.length;){
      re.lastIndex=p;
      const m=re.exec(line);
      if(!m)throw Error('Nieprawidłowy CSV, wiersz '+(i+2));
      parts.push(m[1]===undefined?m[2]:m[1].replace(/""/g,'"'));
      if(re.lastIndex===line.length)break;
      if(re.lastIndex<=p && p!==0)throw Error('Nieprawidłowy CSV');
      if(re.lastIndex===0 && parts.length>1)throw Error('Nieprawidłowy CSV');
      p=re.lastIndex;
    }
    if(parts.length!==(withOp?5:4))throw Error('Nieprawidłowa liczba kolumn w wierszu '+(i+2));
    return {type:parts[0].trim(),key:parts[1],qty:parts[2],size:parts[3],op:withOp?parts[4]:undefined};
  });
}
$('import-button').onclick=()=>$('import').click();
$('import').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try {
    if(file.size>2e6)throw Error('Plik jest za duży (limit 2 MB).');
    const raw=await file.text();
    const input=file.name.toLowerCase().endsWith('.csv')?csv(raw):JSON.parse(raw);
    if(!Array.isArray(input)||!input.length)throw Error('Plik nie zawiera listy reguł.');
    const incoming=input.map(validate);
    const map=new Map(rules.map(r=>[keyOf(r.type,r.key,r.qty,r.op),r]));
    for(const r of incoming){
      const id=keyOf(r.type,r.key,r.qty,r.op), current=map.get(id);
      map.set(id,{...current,...r,size:r.size||current?.size||''});
    }
    if(!confirm('Wczytać '+incoming.length+' reguł? Wpisy z pustym gabarytem nie nadpiszą ustawionych A/B/C.'))return;
    await storage({rules:[...map.values()]});reset();status('Import zakończony.');
  } catch(err){status(err.message);}
};
function load(){chrome.storage.local.get({rules:[],enabled:true}).then(d=>{rules=d.rules;$('enabled').checked=d.enabled;render();});}
chrome.storage.onChanged.addListener((_,area)=>{if(area==='local')load();});load();
