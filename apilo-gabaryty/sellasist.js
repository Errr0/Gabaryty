'use strict';
globalThis.ApiloSellasist = (() => {
  // Sellasist product fields are per unit; never export a size for 2+ units
  // as the dimensions of one product. These are size markers, not measurements.
  const width = Object.freeze({A:8, B:19, C:41});
  function build(rules) {
    const groups = new Map();
    let nonEAN = 0, invalid = 0, missing = 0, conflicts = 0;
    for (const r of rules) {
      if (r?.type !== 'EAN') { nonEAN++; continue; }
      const ean = String(r.key ?? '').trim();
      if (!/^(?:[0-9]{8}|[0-9]{12,14})$/.test(ean)) { invalid++; continue; }
      if (!groups.has(ean)) groups.set(ean, []);
      groups.get(ean).push(r);
    }
    const lines = ['EAN,Szerokość,Głębokość,Wysokość'];
    for (const [ean, entries] of groups) {
      const match = ApiloRules.pick([{ean, qty:1}], entries);
      if (Object.hasOwn(width, match.size)) lines.push(`${ean},${width[match.size]},38,64`);
      else if (match.note?.startsWith('Sprzeczne')) conflicts++;
      else missing++;
    }
    return {csv:'\uFEFF'+lines.join('\r\n')+'\r\n', exported:lines.length-1, nonEAN, invalid, missing, conflicts};
  }
  return {build};
})();
