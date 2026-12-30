(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FamilyPlanner = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const STEPS = { 'Miles & More': 1, Avios: 5, 'Flying Blue': 5, KrisFlyer: 3 };
  const MINIMUMS = { 'Miles & More': 200, Avios: 1000, 'Flying Blue': 625, KrisFlyer: 1500 };
  const RATIOS = { 'Miles & More': [1, 1], Avios: [4, 5], 'Flying Blue': [4, 5], KrisFlyer: [2, 3] };
  const SCENARIOS = [
    { key: 'best', title: 'Günstig', detail: 'niedriger Planungswert' },
    { key: 'real', title: 'Realistisch', detail: 'mittlerer Planungswert' },
    { key: 'cons', title: 'Vorsichtig', detail: 'höherer Planungswert' }
  ];
  function whole(value) { const n = Number(value); return Number.isSafeInteger(n) && n >= 0 ? n : NaN; }
  function converted(source, program, bonus = 0) {
    const points = whole(source), pct = Number(bonus);
    if (!Number.isFinite(points) || !Number.isFinite(pct) || pct < 0 || pct > 100 || !RATIOS[program]) return NaN;
    if (points < MINIMUMS[program]) return 0;
    const transferable = Math.floor(points / STEPS[program]) * STEPS[program];
    const [numerator, denominator] = RATIOS[program];
    return Math.floor((transferable * numerator / denominator) * (100 + pct) / 100);
  }
  function monthsBetween(now, year, month) {
    const y = Number(year), m = Number(month);
    if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) return NaN;
    return (y - now.getFullYear()) * 12 + m - (now.getMonth() + 1);
  }
  function monthReached(input, needed, now = new Date()) {
    const native = whole(input.nativePoints), source = whole(input.sourcePoints), rate = whole(input.monthlyPoints);
    if (![native, source, rate].every(Number.isFinite)) return NaN;
    if (native + converted(source, input.program, input.bonus) >= needed) return 0;
    if (rate === 0) return Infinity;
    // Monotone search respects minimum transfers and steps without rounding every month's accrual.
    let low = 0, high = 1;
    const at = n => native + converted(source + rate * n, input.program, input.bonus);
    while (high < 1200 && at(high) < needed) high *= 2;
    if (high >= 1200 && at(high) < needed) return Infinity;
    while (low + 1 < high) { const mid = Math.floor((low + high) / 2); if (at(mid) >= needed) high = mid; else low = mid; }
    return high;
  }
  function calculate(input, rate, now = new Date()) {
    const adults = whole(input.adults), children = whole(input.children), native = whole(input.nativePoints), source = whole(input.sourcePoints), monthly = whole(input.monthlyPoints);
    if ([input.cashPp, input.taxesPp].some(v => v == null || String(v).trim() === '')) return { error: 'Bitte Cashpreis und die gesamte Award-Zuzahlung aus der Buchung eintragen. Ohne Zuzahlung ist kein seriöser Preisvergleich möglich.' };
    const cashPp = Number(input.cashPp), taxesPp = Number(input.taxesPp), bonus = Number(input.bonus);
    if (!rate || !RATIOS[input.program]) return { error: 'Bitte Ziel, Reiseklasse und Programm wählen.' };
    if ([input.adults, input.children, input.nativePoints, input.sourcePoints, input.monthlyPoints, input.bonus].some(v => v == null || String(v).trim() === '') || ![adults, children, native, source, monthly, cashPp, taxesPp, bonus].every(Number.isFinite) || adults < 1 || adults + children < 2 || adults + children > 8 || cashPp < 0 || taxesPp < 0 || bonus < 0 || bonus > 100) return { error: 'Bitte alle Felder ausfüllen (0, wenn keine Punkte vorhanden sind). 2–8 Personen, mindestens ein Erwachsener und keine negativen Beträge.' };
    // Bei einem vom Nutzer gefundenen Angebot gibt der Wert die Meilen pro Person für den Roundtrip an.
    // Für diesen Modus niemals pauschale Programm-Kinderrabatte oder Saisonfaktoren anwenden.
    const manualMilesRaw = String(input.actualMilesPp ?? '').trim();
    const actualMilesPp = manualMilesRaw === '' ? null : Number(manualMilesRaw);
    if (actualMilesPp !== null && (!Number.isSafeInteger(actualMilesPp) || actualMilesPp < 1)) return { error: 'Bitte für ein konkretes Award-Angebot eine positive ganze Meilenzahl je Person für Hin und Rück eintragen.' };
    const travelLead = monthsBetween(now, input.year, input.month);
    if (!Number.isFinite(travelLead) || travelLead < 0) return { error: 'Bitte einen Reisemonat ab dem aktuellen Monat wählen.' };
    const lead = input.bookingMonth ? monthsBetween(now, ...input.bookingMonth.split('-')) : travelLead;
    if (!Number.isInteger(lead) || lead < 0 || lead > travelLead) return { error: 'Wähle die Buchung zwischen diesem Monat und dem Reisemonat.' };
    const deadline = input.bookingMonth ? 'Buchung' : 'Reise';
    const persons = adults + children;
    const factor = input.season === 'Ferien' ? Number(rate.faktorFerien) : input.season === 'Hauptreisezeit' ? Number(rate.faktorHauptsaison) : Number(rate.faktorNebensaison);
    const childShare = input.program === 'Flying Blue' ? adults + 0.75 * children : persons;
    if (!Number.isFinite(factor) || factor <= 0 || SCENARIOS.some(s => !Number.isFinite(Number(rate[s.key + 'MilesRtPp'])) || Number(rate[s.key + 'MilesRtPp']) <= 0)) return { error: 'Für diese Auswahl fehlen gültige Planungswerte.' };
    const available = native + converted(source, input.program, bonus);
    const projected = native + converted(source + monthly * lead, input.program, bonus);
    const rows = SCENARIOS.map(s => {
      const milesFactor = rate.seasonFactorMode === 'miles-only' || rate.seasonFactorMode === 'included' ? 1 : factor;
      const needed = actualMilesPp !== null ? actualMilesPp * persons : Math.ceil(Number(rate[s.key + 'MilesRtPp']) * milesFactor * childShare);
      const taxes = Math.round(taxesPp * persons * 100) / 100;
      const cash = Math.round(cashPp * persons * 100) / 100;
      const net = cash - taxes;
      const months = monthReached(input, needed, now);
      const gap = Math.max(0, needed - available);
      const projectedGap = Math.max(0, needed - projected);
      const valueCt = cashPp > 0 ? net / needed * 100 : null;
      const feeSharePct = cash > 0 ? taxes / cash * 100 : null;
      let light = 'red', status = 'Punkte reichen voraussichtlich nicht bis zur ' + deadline;
      if (projectedGap === 0 && months <= lead) {
        light = lead - months >= 3 ? 'green' : 'amber';
        if (gap === 0) { light = 'green'; status = 'Punkte reichen rechnerisch schon heute'; }
        else status = light === 'green' ? 'Punkte rechnerisch mit Zeitpuffer erreichbar' : 'Kaum Zeitpuffer bis zur ' + deadline;
      }
      return { ...s, needed, gap, projectedGap, months, taxes, cash, net, valueCt, feeSharePct, light, status, pp: actualMilesPp ?? Math.ceil(needed / childShare) };
    });
    return { persons, actualQuote: actualMilesPp !== null, childDiscount: actualMilesPp === null && input.program === 'Flying Blue' && children > 0, available, projected, lead, factor, rows, ratio: RATIOS[input.program], min: MINIMUMS[input.program], step: STEPS[input.program] };
  }
  return { calculate, converted, monthsBetween, monthReached, SCENARIOS };
});

