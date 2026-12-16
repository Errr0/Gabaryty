'use strict';
globalThis.ApiloRules = (() => {
  const sizeValue = Object.freeze({A:'small', B:'medium', C:'large'});
  const norm = s => String(s ?? '').normalize('NFC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('pl');
  const normalizeKey = (type,key) => type==='SKU' ? String(key??'').trim() : norm(key);
  const keyOf = (type,key,qty,op='=') => JSON.stringify([type,normalizeKey(type,key),Number(qty),op]);
  function pick(items, rules) {
    if (!items?.length || items.some(i => !Number.isSafeInteger(i.qty) || i.qty < 1))
      return {note:'Nie rozpoznano produktów lub ilości w zamówieniu'};
    if (items.length !== 1) return {note:'Kilka pozycji – sprawdź ręcznie'};
    const {sku,ean,name,qty}=items[0];
    const identifiers={SKU:sku,EAN:ean,Nazwa:name};
    const exact=[], ranges=[];
    for(const r of rules){
      const product=identifiers[r.type];
      if(!product || normalizeKey(r.type,product)!==normalizeKey(r.type,r.key) || !Object.hasOwn(sizeValue,r.size)) continue;
      const limit=Number(r.qty), op=r.op??'=';
      if(!Number.isSafeInteger(limit)||limit<0)continue;
      if(op==='=' && qty===limit)exact.push(r.size);
      else if((op==='>' && qty>limit)||(op==='<' && qty<limit))ranges.push(r.size);
    }
    const candidates=exact.length?exact:ranges;
    if(new Set(candidates).size>1) return {note:'Sprzeczne reguły – sprawdź ręcznie'};
    const size=candidates[0];
    return size ? {size} : {note:'Brak reguły dla produktu i tej liczby sztuk'};
  }
  function parseOrder(html) {
    const t=document.createElement('template');
    t.innerHTML=html; // The template is never inserted into the page.
    const candidates=[];
    const deliveries=new Set(Array.from(t.content.querySelectorAll('.static-info .name'))
      .filter(el=>/^dostawa\s*:?$/.test(norm(el.textContent)))
      .map(el=>norm(el.parentElement.querySelector('.value')?.textContent)).filter(Boolean));
    for (const table of t.content.querySelectorAll('table')) {
      for (let i=0;i<table.rows.length;i++) {
        const hdr=table.rows[i];
        if (!Array.from(hdr.cells).some(c=>c.tagName==='TH')) continue;
        const cols=Array.from(hdr.cells,c=>norm(c.textContent));
        const count=cols.findIndex(c=>/^(ilość|ilosc|liczba sztuk|sztuki|qty|quantity)(?: \[?szt\.?\]?)?$/.test(c));
        const sku=cols.findIndex(c=>/^(sku|kod sku|symbol|kod produktu|indeks)$/.test(c));
        const ean=cols.findIndex(c=>/^(ean|kod ean)$/.test(c));
        const combined=cols.findIndex(c=>/^sku\s*\/\s*ean$/.test(c));
        const name=cols.findIndex(c=>/^(produkt|nazwa produktu|nazwa towaru|towar|nazwa|pozycja|tytuł oferty|nazwa oferty)$/.test(c));
        if (count<0 || (sku<0 && ean<0 && combined<0 && name<0)) continue;
        const rows=[];
        for (const row of Array.from(table.rows).slice(i+1)) {
          if (row.parentElement.tagName==='TFOOT') continue;
          if (!row.cells.length) continue;
          if (row.cells.length!==cols.length || Array.from(row.cells).some(c=>c.colSpan!==1 || c.rowSpan!==1)) {rows.push(null);continue;}
          const quantity=row.cells[count].textContent.trim();
          const q=quantity.match(/^(\d+)(?:[,.]0+)?(?:\s*szt\.?)?$/i);
          const product=name>=0 ? row.cells[name] : null;
          const link=product ? Array.from(product.querySelectorAll('a')).find(a=>a.textContent.trim()) : null;
          const split=combined>=0 ? row.cells[combined].textContent.trim().split(/\s+\/\s+|\/(?=\s*(?:[0-9]{8,14}|[-–—])\s*$)/u) : [];
          const cleanCode=v=>/^(?:[-–—]+)?$/.test(String(v??'').trim()) ? '' : String(v).trim();
          const item={qty:q?Number(q[1]):NaN,
            sku:cleanCode(sku>=0 ? row.cells[sku].textContent : split[0] ?? product?.querySelector('[data-sku]')?.getAttribute('data-sku')),
            ean:cleanCode(ean>=0 ? row.cells[ean].textContent : split[1]),
            name:(link||product)?.textContent.trim()||''};
          // Apilo includes the delivery as a separate line in this table.
          if(combined>=0 && !item.sku && !item.ean && !product?.querySelector('a') && deliveries.has(norm(item.name))) continue;
          rows.push(item.sku||item.ean||item.name ? item : null);
        }
        candidates.push(rows);
        break;
      }
    }
    return candidates.length===1 && candidates[0].length && candidates[0].every(Boolean) ? candidates[0] : null;
  }
  return {sizeValue,keyOf,pick,parseOrder};
})();
