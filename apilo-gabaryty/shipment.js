'use strict';
(() => {
  const {sizeValue,pick,parseOrder}=globalThis.ApiloRules;
  const formSel='form[name="warehousebundle_shipment"]';
  const rowSel='tr[data-role="shipment-preferences"]';
  const groupSel='[data-role="inpost-dimension-choice"]';
  const memo=new Map(), statuses=new WeakMap(), override=new Map(), autoClick=new WeakSet();
  let rules=[], active=true, generation=0, timer;
  const urlFor=row=>{
    const a=row.querySelector('a[href^="/order/order/detail/"]');
    if (!a) return null;
    const url=new URL(a.getAttribute('href'),location.origin);
    return url.origin===location.origin && /^\/order\/order\/detail\/[\w-]+\/?$/.test(url.pathname) && !url.search && !url.hash ? url.href : null;
  };
  function localStatus(group,msg) {
    let node=statuses.get(group);
    if (!node?.isConnected) {
      node=document.createElement('small');
      node.setAttribute('role','status');
      node.style.cssText='display:block;margin:4px 0;color:#455489';
      group.after(node);
      statuses.set(group,node);
    }
    if(node.textContent!==msg) node.textContent=msg;
  }
  async function getOrder(url) {
    if (!memo.has(url)) {
      const job=(async()=>{
        const res=await fetch(url,{credentials:'same-origin',mode:'same-origin',redirect:'error',signal:AbortSignal.timeout(10000)});
        if (!res.ok) throw Error('HTTP '+res.status);
        return parseOrder(await res.text());
      })();
      memo.set(url,job);
      job.then(v=>{if(!v) setTimeout(()=>{if(memo.get(url)===job)memo.delete(url);},20000);},
        ()=>setTimeout(()=>{if(memo.get(url)===job)memo.delete(url);},10000));
    }
    return memo.get(url);
  }
  function schedule() {
    clearTimeout(timer);
    timer=setTimeout(run,150);
  }
  async function run() {
    const runId=++generation;
    for (const row of document.querySelectorAll(formSel+' '+rowSel)) {
      if(runId!==generation) return;
      const groups=row.querySelectorAll(groupSel);
      if(!groups.length)continue;
      if(groups.length!==1) {
        for(const g of groups) localStatus(g,'Gabaryty: kilka paczek – sprawdź ręcznie');
        continue;
      }
      const g=groups[0], url=urlFor(row);
      const note=msg=>{if(g.isConnected) localStatus(g,'Gabaryty: '+msg);};
      if (!active) {note('automatyczne zaznaczanie wyłączone');continue;}
      if (!rules.length) {note('brak produktów z uzupełnionym A/B/C');continue;}
      if (!url) {note('nie znaleziono linku do zamówienia');continue;}
      let radios=[...g.querySelectorAll('input[type="radio"][name$="[inpost_dimension_choice]"]')];
      if(radios.length!==3 || !Object.values(sizeValue).every(v=>radios.some(r=>r.value===v))) {
        note('nierozpoznane opcje – sprawdź ręcznie');continue;
      }
      if(override.has(url)) {note('wybór ręczny – bez zmian');continue;}
      let items;
      try {items=await getOrder(url);} catch {note('nie udało się odczytać zamówienia');continue;}
      if(!g.isConnected || runId!==generation)continue;
      if(override.has(url)) {note('wybór ręczny – bez zmian');continue;}
      const choice=pick(items,rules);
      if(!choice.size) {note(choice.note);continue;}
      const radio=radios.find(r=>r.value===sizeValue[choice.size]);
      if(!radio?.isConnected || radio.matches(':disabled')){note('opcja niedostępna');continue;}
      if(!radio.checked) {
        autoClick.add(radio);
        try {radio.click();} finally {autoClick.delete(radio);}
      }
      note(radio.checked ? 'wybrano '+choice.size+(choice.mixed?' · kilka pozycji, sprawdź wymiary gotowej paczki':'') : 'nie udało się zaznaczyć '+choice.size);
    }
  }
  document.addEventListener('change',e=>{
    if(!e.isTrusted || autoClick.has(e.target) || !e.target.matches?.(groupSel+' input[type="radio"]')) return;
    const row=e.target.closest(rowSel);
    const url=row&&urlFor(row);
    if(url){override.set(url,e.target.value);schedule();}
  },true);
  function load() {
    generation++;
    chrome.storage.local.get({rules:[],enabled:true}).then(data=>{
      rules=Array.isArray(data.rules)?data.rules.filter(r=>r && Object.hasOwn(sizeValue,r.size)):[];
      active=data.enabled;
      schedule();
    });
  }
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(changes.rules||changes.enabled))load();});
  const obs=new MutationObserver(records=>{
    const changed=records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>
      n.nodeType===1 && (n.matches(formSel+','+rowSel+','+groupSel+','+groupSel+' input') || n.querySelector(formSel+','+rowSel+','+groupSel))
    ));
    if(changed)schedule();
  });
  obs.observe(document.body,{childList:true,subtree:true});
  load();
})();
