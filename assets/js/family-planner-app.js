(() => {
  const $ = id => document.getElementById(id);
  const fmt = n => Number(n).toLocaleString('de-DE', { maximumFractionDigits: 0 });
  const euro = n => `${Number(n).toLocaleString('de-DE', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
  const decimal = n => Number(n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const months = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  const sourceNames = { 'Miles & More':'PAYBACK', Avios:'Membership Rewards', 'Flying Blue':'Membership Rewards', KrisFlyer:'Membership Rewards' };
  const ratios = { 'Miles & More':'1:1', Avios:'5:4 über British Airways', 'Flying Blue':'5:4', KrisFlyer:'3:2' };
  const durations = { 'Miles & More':'bis zu 5 Werktage', Avios:'bis zu 1 Werktag', 'Flying Blue':'bis zu 1 Werktag', KrisFlyer:'bis zu 15 Werktage' };
  const rows = () => window.MILES_PLANNER_AWARD_RATES?.rates || [];
  const state = { cashEdited:false, taxesEdited:false, program:null };
  const balances = new Map();
  function syncProgram() {
    syncEconomy($('program'), $('cabin'));
    const next = $('program').value, prev = state.program;
    if (prev === next) return;
    if (prev !== null) {
      balances.set(prev, { native:$('nativePoints').value, bonus:$('bonus').value });
      balances.set(sourceNames[prev], { source:$('sourcePoints').value, monthly:$('monthlyPoints').value });
      const saved = balances.get(next), source = balances.get(sourceNames[next]);
      $('nativePoints').value = saved?.native ?? '0';
      $('bonus').value = saved?.bonus ?? '0';
      $('sourcePoints').value = source?.source ?? '0';
      $('monthlyPoints').value = source?.monthly ?? '0';
      $('contextHint').textContent = 'Meilenprogramm gewechselt. Punktestände werden nach Währung getrennt gehalten; prüfe die Eingaben und Transferannahmen.';
      $('contextHint').hidden = false;
    }
    state.program = next;
  }
  function resetQuote() {
    $('actualMilesPp').value = '';
    state.cashEdited = false;
    state.taxesEdited = false;
  }

  function rateFor() { return rows().find(r => r.ziel === $('destination').value && r.programm === $('program').value && r.klasse === $('cabin').value); }
  function seasonFactor(rate) { return Number(rate[$('season').value === 'Ferien' ? 'faktorFerien' : $('season').value === 'Hauptreisezeit' ? 'faktorHauptsaison' : 'faktorNebensaison']); }
  function setSuggestedPrice() {
    const rate = rateFor(); if (!rate) return;
    if (rate.klasse === 'Economy') {
      $('mmAirlineGroup').hidden = true;
      $('cashPp').value = $('taxesPp').value = '';
      $('cashHint').textContent = 'Optionaler Kaufpreis für Hin- und Rückflug';
      $('taxesHint').textContent = 'Bitte aus der konkreten Buchung übernehmen';
      $('feesContext').textContent = 'Economy ab Europa · Miles & More Partnertabelle vom 03.03.2026. Dynamische Tarife können abweichen. Für den Preisvergleich brauche ich beide Eurobeträge.';
      return;
    }
    const factor = seasonFactor(rate);
    const isMM = $('program').value === 'Miles & More';
    const partner = isMM && $('mmAirline').value === 'partner';
    $('mmAirlineGroup').hidden = !isMM;
    if (!state.cashEdited) $('cashPp').value = Math.round(rate.cashPp * factor);
    // Zuschläge sind nicht automatisch saisonabhängig. Keine Multiplikation mit Ferien-Faktor.
    if (!state.taxesEdited) $('taxesPp').value = partner ? '' : String(rate.realTaxesRtPp);
    $('cashHint').textContent = state.cashEdited ? 'Dein manuell eingetragener Vergleichspreis' : 'Saisonabhängiger Planungswert, kein Livepreis';
    const ref = !partner && isMM ? rate.gebuehrenReferenz : null;
    $('taxesHint').textContent = state.taxesEdited ? 'Deine manuell eingetragene Gesamtzuzahlung je Person (Roundtrip)'
      : partner ? 'Bitte die Zuzahlung aus der Partner-Awardbuchung eintragen'
      : ref ? `${ref.teilpreise ? "Addierte Teilpreise" : ref.geschaetzt ? "Geschätzter Planungswert" : "Historische Referenz"} ${ref.strecke} (${ref.datum}) für Hin- und Rückflug. Bitte mit deiner Suche abgleichen.`
      : `Schätzung vom ${rate.gebuehrenDatenstand || '10.05.2026'}. Bitte die Zuzahlung aus deiner aktuellen Suche eintragen.`;
    $('feesContext').textContent = partner
      ? 'Miles & More mit Partnerairline: Es gibt keinen einheitlichen Zuschlag. Trage Steuern, Flughafen- und Airline-Gebühren aus dem konkreten Angebot ein.'
      : ref ? `Lufthansa Group: ${ref.strecke}, ${ref.kabine}, ${ref.teilpreise ? "Planungswert aus addierten Teilpreisen" : ref.geschaetzt ? "geschätzter Planungswert" : "historische Referenz"} für Hin und Rückflug: ${euro(ref.betrag)} je Person (Quellenstand ${ref.datum}). ${ref.basis || ""} Der tatsächliche Buchungspreis geht immer vor.`
      : isMM ? 'Lufthansa-Group-Zuschläge können je nach Strecke und Kabine deutlich höher ausfallen als ältere Schätzwerte. Bitte den konkreten Gesamtbetrag einschließlich YQ/YR, Steuern und Gebühren eingeben.'
      : 'Bei anderen Programmen sind die vorgegebenen Gebühren lediglich ältere Orientierungswerte; je Airline und Strecke können sie erheblich abweichen.';
  }
  function readInput() {
    const [year, month] = $('travelMonth').value.split('-').map(Number);
    return { adults:$('adults').value, children:$('children').value, season:$('season').value, month, year, bookingMonth:$('bookingMonth').value,
      program:$('program').value, nativePoints:$('nativePoints').value, sourcePoints:$('sourcePoints').value,
      monthlyPoints:$('monthlyPoints').value, bonus:$('bonus').value, cashPp:$('cashPp').value, taxesPp:$('taxesPp').value, actualMilesPp:$('actualMilesPp').value };
  }
  function monthAfter(amount) {
    if (!Number.isFinite(amount)) return 'mit dieser Sammelrate nicht erreichbar';
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + amount);
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  }
  function programCard(name) {
    const source = sourceNames[name];
    return `<article class="program-card${$('program').value === name ? ' active' : ''}"><span class="program-kicker">${source.toUpperCase()} → ${name.toUpperCase()}</span><h3>${name}</h3><div class="program-ratio">${ratios[name]}</div><p>Ab ${fmt(({'Miles & More':200, Avios:1000,'Flying Blue':625,KrisFlyer:1500})[name])} ${source} Punkten · Transfer ${durations[name]}</p><button type="button" data-program="${name}" aria-label="${name} im Rechner auswählen">Im Rechner vergleichen ↗</button></article>`;
  }
  function renderProgramCards() { $('programCards').innerHTML = ['Miles & More','Avios','Flying Blue','KrisFlyer'].map(programCard).join(''); }
  function applyLinkPrefill() {
    const params = new URLSearchParams(window.location.search);
    const normalized = value => String(value || '').trim().toLowerCase();
    const aliases = {
      ziel: { thailand:'Thailand', 'usa-east':'USA East', 'usa east':'USA East', newyork:'USA East', 'new-york':'USA East' },
      klasse: { business:'Business', 'business class':'Business', 'premium-economy':'Premium Economy', 'premium economy':'Premium Economy', premium:'Premium Economy' },
      programm: { 'miles-and-more':'Miles & More', 'miles & more':'Miles & More', 'flying-blue':'Flying Blue', 'flying blue':'Flying Blue', avios:'Avios', krisflyer:'KrisFlyer' },
      reisezeit: { ferien:'Ferien', hauptreisezeit:'Hauptreisezeit', nebensaion:'Nebensaison', nebensaison:'Nebensaison' }
    };
    const applied = [];
    for (const [key, id] of [['ziel','destination'],['klasse','cabin'],['programm','program'],['reisezeit','season']]) {
      const raw = params.get(key);
      if (!raw) continue;
      const wanted = aliases[key][normalized(raw)] || raw;
      const element = $(id);
      const option = [...element.options].find(item => normalized(item.value) === normalized(wanted));
      if (option) { element.value = option.value; applied.push(option.textContent); }
    }
    for (const [key, id, min, max, label] of [['erwachsene','adults',1,8,'Erwachsene'],['kinder','children',0,7,'Kinder']]) {
      const raw = params.get(key);
      if (!raw || !/^\d+$/.test(raw)) continue;
      const number = Number(raw);
      if (number >= min && number <= max) { $(id).value = String(number); applied.push(`${number} ${label}`); }
    }
    if (applied.length) {
      const hint = $('contextHint');
      hint.textContent = `Deine Auswahl: ${applied.join(' · ')}. Du kannst alle Werte ändern.`;
      hint.hidden = false;
    }
  }
  function render() {
    const rate = rateFor(), input = readInput();
    const source = sourceNames[input.program], ratio = ratios[input.program];
    $('nativeLabel').textContent = `${input.program} Meilen heute`;
    $('sourceLabel').textContent = `${source} Punkte übertragbar`;
    $('monthlyLabel').textContent = `${source} Punkte pro Monat`;
    $('transferHint').textContent = `${source} → ${input.program} · ${ratio}. Ein Bonus gilt nur für einen zukünftigen Transfer.`;
    $('resultTitle').textContent = `${$('destination').selectedOptions[0]?.textContent || ''} für ${Number(input.adults) + Number(input.children) || '—'}`;
    $('resultSubtitle').textContent = `${input.program} · ${$('cabin').value} · ${months[input.month - 1] || '—'} ${input.year || ''} · ${input.season}`;
    const partial = rate?.klasse === 'Economy' && (!input.cashPp || !input.taxesPp || Number(input.cashPp) === 0);
    const result = FamilyPlanner.calculate(partial ? {...input, cashPp:input.cashPp || 0, taxesPp:input.taxesPp || 0} : input, rate);
    $('bookingMonth').max = $('travelMonth').value;
    $('shareStatus').textContent = '';
    $('printPlan').disabled = $('sharePlan').disabled = Boolean(result.error);
    const error = $('inputError');
    error.hidden = !result.error; error.textContent = result.error || '';
    if (result.error) { $('mobileStatusText').textContent = 'Eingaben prüfen'; $('resultContent').innerHTML = '<p>Prüfe die Eingaben. Sobald sie gültig sind, erscheint der Vergleich hier.</p>'; renderProgramCards(); return; }
    const realistic = result.rows[1];
    const fixedChart = input.program === 'Miles & More' && rate.seasonFactorMode === 'miles-only' && result.rows.every(s => s.needed === realistic.needed);
    $('mobileStatusText').textContent = `${fmt(realistic.needed)} ${input.program === 'Avios' ? 'Avios' : 'Meilen'} · ${realistic.light === 'green' ? 'Grün' : realistic.light === 'amber' ? 'Gelb' : 'Rot'}`;
    const when = input.bookingMonth ? 'Buchung' : 'Reise';
    const unit = input.program === 'Avios' ? 'Avios' : 'Meilen';
    const leadText = when + ' im ' + monthAfter(result.lead);
    state.summary = [$('resultTitle').textContent, $('resultSubtitle').textContent, 'Hin und zurück · ' + fmt(realistic.needed) + ' ' + unit, leadText + ' · dann fehlen ' + fmt(realistic.projectedGap) + ' ' + unit, partial ? 'Kaufpreis oder Zuzahlung noch offen' : 'Zuzahlung ' + euro(realistic.taxes) + ' · Kaufpreis ' + euro(realistic.cash), 'Planungswerte ohne Verfügbarkeitsprüfung · praemienflug-planer.de'].join('\n');
    const card = s => `<article class="scenario-card${s.key === 'real' ? ' selected' : ''}"><div class="scenario-top"><div><strong>${s.title}</strong><small>${s.detail}</small></div><span class="light ${s.light}">${s.light === 'green' ? '● Grün' : s.light === 'amber' ? '● Gelb' : '● Rot'}</span></div><div class="scenario-stats"><div><span>Bedarf gesamt</span><b>${fmt(s.needed)}</b></div><div><span>Heute fehlen</span><b>${fmt(s.gap)}</b></div><div><span>Dealwert</span><b>${partial || s.valueCt === null ? '—' : s.valueCt <= 0 ? 'kein Wert' : `${decimal(s.valueCt)} ct`}</b></div></div><p>${s.status}. ${s.projectedGap ? `Bis zur ${when} fehlen etwa ${fmt(s.projectedGap)} ${unit}.` : `Ziel rechnerisch im ${monthAfter(s.months)}.`}</p></article>`;
    const scenarios = result.actualQuote
      ? `<div class="scenario-heading"><h3>Dein konkretes Award-Angebot</h3></div>${card({ ...realistic, title:'Manueller Meilenpreis', detail:'Hin- und Rückflug zusammen, je Person' })}<p class="chart-note">Du hast einen echten Meilenpreis eingegeben. Der Rechner übernimmt ihn statt der Planungsmatrix. Dies bestätigt weder Buchbarkeit noch die Verfügbarkeit für mehrere Personen.</p>`
      : fixedChart
      ? `<div class="scenario-heading"><h3>Ein Chartwert statt drei Schätzungen</h3></div>${card({ ...realistic, title:'Partnerchart als Planungsanker', detail:'gleicher Meilenwert für alle drei Annahmen' })}<p class="chart-note">Für diese Strecke gilt im Partnerchart ein fester Meilenwert. Bei dynamisch bepreisten Lufthansa-Group-Flügen kann der tatsächliche Preis abweichen. Prüfe ihn vor dem Transfer in der Buchung.</p>`
      : `<div class="scenario-heading"><h3>Drei Wege im Vergleich</h3><small>alle Werte für die Familie</small></div>${result.rows.map(card).join('')}`;
    const childNote = result.childDiscount ? '<p>Flying Blue: Für Kinder von 2–11 Jahren sind hier 25 % weniger Meilen als Planungsannahme berücksichtigt. Prüfe die Bedingungen für den konkreten Reward-Tarif. Zuzahlungen bleiben für jede Person voll angesetzt.</p>' : Number(input.children) ? '<p>Kinder von 2–11 Jahren werden hier vorsichtig mit vollem Meilenpreis gerechnet. Ein möglicher Child’s-Award-Rabatt hängt vom konkreten Programm und der Airline ab.</p>' : '';
    const transferNote = Number(input.bonus) > 0 ? `Der eingegebene Bonus von ${fmt(input.bonus)} % ist nur eine Annahme, keine bestätigte Aktion. ` : '';
    const manualFeesWarning = result.actualQuote && !state.taxesEdited ? ' Du nutzt echte Meilen, aber noch den Gebühren-Planungswert: Bitte die tatsächliche Zuzahlung für beide Richtungen manuell ersetzen.' : '';
    const lowMilesWarning = result.actualQuote && (realistic.needed / result.persons) <= 1000 ? ' Auffällig geringer Meilenpreis: Der rechnerische Centwert pro Meile kann dadurch extrem hoch wirken, ohne dass das Angebot ein guter Deal sein muss. Vergleiche unbedingt den vollständigen Cashpreis, Gepäck und Tarifbedingungen.' : '';
    const feeWarning = realistic.net < 0 ? `Kaufticket ${euro(-realistic.net)} günstiger: Beim Award zahlst du mehr und setzt zusätzlich Meilen ein. Diese Einlösung ist gegenüber dem vergleichbaren Kaufticket wirtschaftlich schlechter.` : realistic.net === 0 ? 'Kein Preisvorteil: Der Award kostet bar genau so viel wie das Kaufticket, erfordert aber zusätzlich Meilen.' : realistic.feeSharePct >= 50 ? `Hoher Geldanteil: Die Zuzahlungen machen rund ${fmt(realistic.feeSharePct)} % des vergleichbaren Cashpreises aus. Prüfe dringend einen bezahlten Flug oder andere Programme/Airlines.` : 'Der Preisvorteil vor Bewertung deiner Meilen ist positiv; prüfe trotzdem Routing, Gepäck, Tarif und Verfügbarkeit.';
    $('resultContent').innerHTML = `<div class="focus-result"><span class="overline">${result.actualQuote ? 'DEIN MANUELL EINGEGEBENES ANGEBOT' : fixedChart ? 'CHART-ANKER FÜR DIE FAMILIE' : 'REALISTISCHER FAMILIENBEDARF'}</span><strong>${fmt(realistic.needed)} ${input.program === 'Miles & More' ? 'Meilen' : input.program === 'Avios' ? 'Avios' : 'Meilen'}</strong><p>${fmt(result.persons)} Personen · Hin- und Rückflug · ${leadText}</p></div>
      <div class="metric-line"><div class="metric"><span>Heute nach Transfer*</span><strong>${fmt(result.available)}</strong></div><div class="metric"><span>Bis zur ${when}*</span><strong>${fmt(result.projected)}</strong></div><div class="metric"><span>Dann fehlen</span><strong>${fmt(realistic.projectedGap)}</strong></div></div>
      <p class="plan-line">Heute fehlen ${fmt(realistic.gap)} ${unit}. Bis zur ${when} kommen rechnerisch ${fmt(result.projected - result.available)} hinzu. ${input.bookingMonth ? '' : 'Plane die Buchung separat ein, denn du brauchst die Meilen bereits vor dem Abflug.'}</p>
      ${scenarios}
      ${partial ? '<div class="deal-box"><h3>Was kostet der Flug?</h3><p>Für den Vergleich trage bitte Kaufpreis und Zuzahlung pro Person ein.</p></div>' : `<div class="deal-box"><h3>Der Cashvergleich</h3><div class="deal-grid"><div><span>Cashpreis gesamt</span><strong>${euro(realistic.cash)}</strong></div><div><span>Award-Zuzahlung gesamt</span><strong>${euro(realistic.taxes)}</strong></div><div><span>${realistic.net < 0 ? 'Kaufticket günstiger um' : 'Geldersparnis vor Meileneinsatz'}</span><strong>${euro(Math.abs(realistic.net))}</strong></div><div><span>Rechnerisch pro Meile</span><strong>${realistic.valueCt === null ? '—' : realistic.valueCt <= 0 ? 'kein positiver Wert' : `${decimal(realistic.valueCt)} ct`}</strong></div></div><p class="fee-alert">${feeWarning}${manualFeesWarning}${lowMilesWarning}</p><p>Dealwert = (Cashpreis − gesamte Award-Zuzahlungen) ÷ eingesetzte Meilen × 100. Diese Differenz ist keine Nettoersparnis gegenüber einem Nullwert für Meilen: Die eingesetzten Meilen haben selbst einen Wert. Vergleiche dieselbe Strecke, Klasse, Gepäck und Tarifbedingungen.</p></div>`}
      <div class="result-foot"><strong>Meine Einordnung:</strong> ${transferNote}${source} → ${input.program}: ${ratio}, Mindesttransfer ${fmt(result.min)} Punkte. ${childNote}<p>* Bereits vorhandene ${input.program} Meilen plus nur transferierbare ${source} Punkte; monatliche Punkte werden bis zur ${when} hochgerechnet. Die Ampel berücksichtigt den Zeitpuffer bis zur ${when}. Freie Plätze und die Dauer des Transfers musst du separat prüfen. Bei Flying Blue können Light, Standard und Flex verschiedene Leistungen enthalten. Economy ab Europa nach Miles &amp; More Partnertabelle vom 03.03.2026, ohne Gebührenvorgabe. Übrige Klassen: Planungsmatrix 10.05.2026, teils kalibriert 26.08.2026. Gebührenbasis: geprüft am 26.12.2026; USA mit eigenen Dezember-Teilpreisen und Schätzung für New York Business, Südafrika und Thailand mit gerundeten Dezember-Planungswerten, Tokio mit historischer Oktober-Referenz, übrige Ziele mit älteren Schätzwerten. Weitere Erhöhungen oder abweichende Routings können höhere Gebühren ergeben. Kein Liveangebot. Die automatische Gebührenvorgabe ist in allen drei Szenarien gleich; du kannst sie manuell überschreiben.</p></div>`;
    renderProgramCards();
  }
  function init() {
    const today = new Date();
    const suggestedPriceFields = new Set(['destination', 'cabin', 'season', 'program']);
    $('travelMonth').min = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`;
    if ($('travelMonth').value < $('travelMonth').min) $('travelMonth').value = `${today.getFullYear()+2}-07`;
    $('bookingMonth').min = $('travelMonth').min;
    applyLinkPrefill();
    $('printPlan').onclick = () => window.print();
    $('sharePlan').onclick = async () => {
      const text = state.summary;
      try {
        if (navigator.share) await navigator.share({text});
        else { await navigator.clipboard.writeText(text); $('shareStatus').textContent = 'Kurzfassung kopiert.'; }
      } catch (e) { if (e.name !== 'AbortError') $('shareStatus').textContent = text; }
    };
    // Prefill must not relabel the illustrative PAYBACK balance as Membership Rewards.
    if ($('program').value !== 'Miles & More') { $('nativePoints').value = '0'; $('sourcePoints').value = '0'; $('monthlyPoints').value = '0'; }
    if (new URLSearchParams(location.search).get('quelle') === 'amex') {
      for (const id of ['nativePoints','sourcePoints','monthlyPoints','bonus']) $(id).value = '0';
      $('contextHint').hidden=false;
      $('contextHint').textContent='Die Übernahme aus dem Amex-Rechner war nicht möglich. Trage dein Ergebnis bitte von Hand ein.';
    }
    const token = location.hash.slice(1);
    if (/^plan-[a-f0-9-]{36}$/.test(token)) {
      try {
        const data = JSON.parse(sessionStorage.getItem(token));
        if (data && data.program === $('program').value && ['nativePoints','sourcePoints','monthlyPoints'].every(k => Number.isSafeInteger(data[k]) && data[k] >= 0)) {
          for (const k of ['nativePoints','sourcePoints','monthlyPoints']) $(k).value = data[k];
          $('contextHint').hidden = false;
          if (data.origin === 'amex') {
            const amount = data.sourcePoints ? fmt(data.sourcePoints)+' PAYBACK Punkte' :
              fmt(data.nativePoints)+(data.program==='Avios'?' Avios':' Meilen');
            $('contextHint').textContent = `Aus dem Amex-Rechner übernommen: ${amount}${data.program==='Avios'?'':' für '+data.program}. Es wurden keine Punkte übertragen. Wähle euer Ziel, die Reiseklasse und die Reisenden. Ergänze nur weiteres Guthaben.`;
          } else {
            $('contextHint').textContent = 'Werte übernommen. Ergänze deine übrigen Punkte und prüfe die Reisedaten.';
          }
        }
        else throw new Error('Kein gespeicherter Plan');
      } catch {
        for (const id of ['nativePoints','sourcePoints','monthlyPoints']) $(id).value = '0';
        $('contextHint').hidden = false;
        $('contextHint').textContent = 'Bitte Punktestände manuell ergänzen.';
      }
    }
    syncProgram();
    $('cashPp').addEventListener('input', () => { state.cashEdited = true; $('cashHint').textContent = 'Dein manuell eingetragener Vergleichspreis'; render(); });
    $('taxesPp').addEventListener('input', () => { state.taxesEdited = true; $('taxesHint').textContent = 'Deine manuell eingetragene Gesamtzuzahlung je Person (Roundtrip)'; render(); });
    $('plannerForm').addEventListener('input', e => { if (e.target.id !== 'cashPp' && e.target.id !== 'taxesPp' && !suggestedPriceFields.has(e.target.id)) render(); });
    $('plannerForm').addEventListener('change', e => { if (suggestedPriceFields.has(e.target.id)) { syncProgram(); resetQuote(); setSuggestedPrice(); } render(); });
    $('plannerForm').addEventListener('submit', e => e.preventDefault());
    $('mmAirline').addEventListener('change', () => { resetQuote(); setSuggestedPrice(); render(); });
    $('programCards').addEventListener('click', e => { const button = e.target.closest('[data-program]'); if (!button) return; if ($('program').value !== button.dataset.program) { $('program').value = button.dataset.program; syncProgram(); resetQuote(); setSuggestedPrice(); } render(); $('planen').scrollIntoView({ behavior: 'smooth' }); $('program').focus({ preventScroll:true }); });
    setSuggestedPrice(); render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();


