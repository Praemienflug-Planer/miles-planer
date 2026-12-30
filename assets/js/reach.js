(() => {
  const $ = id => document.getElementById(id);
  const num = id => Number($(id).value);
  const fmt = n => n.toLocaleString('de-DE',{maximumFractionDigits:2});
  const names = {'USA East':'USA Ostküste','USA West':'USA Westküste'};
  const keys = ['Dubai','Japan','Malediven','Südafrika','Thailand','USA East','USA West'];
  const title = z => names[z] || z;
  let extra = false, focus = '', list = [], unit;
  const image = z => 'pic p'+keys.indexOf(z);
  function show() {
    const row = list.find(r=>r.ziel===focus);
    $('view').style.setProperty('--flown',(row ? 100*(row.needed-row.gap)/row.needed : 0)+'%');
    $('scene').className = row ? image(focus) : 'pic p7';
    $('flag').textContent = row ? row.gap ? 'Noch offen' : row.fresh ? 'Neu erreichbar' : 'Meilen reichen' : '';
    $('place').textContent = row ? title(focus) : 'Reise prüfen';
    $('caption').textContent = !row ? '' : row.gap ? 'Noch '+fmt(row.gap)+' '+unit : fmt(row.needed)+' '+unit+' für alle';
    $('prev').disabled = $('next').disabled = !row;
  }
  function render() {
    const program = $('programm').value, mm = program==='Miles & More';
    syncEconomy($('programm'),$('klasse'));
    const klasse=$('klasse').value, season=$('season').value;
    const adults=num('adults'), children=num('kids'), balance=num('balance'), monthlyPoints=num('monthly');
    const total = balance+(extra ? 10000 : 0);
    unit = program==='Avios'?'Avios':'Meilen';
    $('monthly-title').textContent = mm?'PAYBACK / Monat':'MR / Monat';
    $('reading').textContent = fmt(total);
    $('balance-title').textContent = (extra?'Teststand':'Guthaben')+' in '+unit;
    $('plus').textContent = extra?'− 10.000 zurücksetzen':'+ 10.000 '+unit+' testen';
    $('plus').setAttribute('aria-pressed',String(extra));

    const economy = klasse==='Economy';
    $('note').textContent = 'Beispielwerte zum Anpassen · Hin und zurück · Planungswerte ohne Live-Verfügbarkeit. '+(economy?'Economy nur für Miles & More. Partnerwerte ohne Saisonaufschlag. Zuzahlungen bitte im Familienrechner ergänzen.':'Zuzahlungen sind Schätzungen für alle Reisenden.');
    const box = $('quick-result');
    list = [];
    if (!$('flight-form').checkValidity() || adults+children<2 || adults+children>8) {
      $('change').textContent = 'Bitte prüfe die Eingaben. Wähle insgesamt 2 bis 8 Reisende.';
      box.replaceChildren(); $('count').textContent=''; show(); return;
    }
    const now = new Date();
    for(const rate of window.MILES_PLANNER_AWARD_RATES.rates) {
      if(rate.programm!==program || rate.klasse!==klasse) continue;
      const result = FamilyPlanner.calculate({adults,children,program,season,year:now.getFullYear(),month:now.getMonth()+1,
        nativePoints:total,sourcePoints:0,monthlyPoints,bonus:0,cashPp:0,taxesPp:rate.realTaxesRtPp??0},rate,now);
      if(result.error) continue;
      const row=result.rows[1];
      list.push({...row,ziel:rate.ziel,fresh:!row.gap && row.needed>balance});
    }
    list.sort((a,b)=>a.needed-b.needed);
    const limit = list.at(-1)?.needed || 1;
    const slider = $('slider');
    slider.max = limit;
    slider.step = limit % 1000 || total % 1000 ? 1 : 1000;
    slider.value = Math.min(total,limit);
    slider.style.setProperty('--pos',100*Number(slider.value)/limit+'%');
    slider.setAttribute('aria-valuetext',fmt(total)+' '+unit);
    $('scale-mid').textContent=fmt(Math.round(limit/2));
    $('scale-max').textContent=fmt(limit);
    const covered=list.filter(r=>!r.gap), next=list.find(r=>r.gap);
    const unlocked=list.filter(r=>r.needed>balance && r.needed<=balance+10000);
    focus=(list.find(r=>r.fresh) || next || covered.at(-1))?.ziel;
    show();
    $('change').textContent = unlocked.length ? (extra?'Neu dabei: ':'Mit 10.000 mehr erreichbar: ')+unlocked.map(r=>title(r.ziel)).join(', ')+'.' :
      next ? (extra?'Kein weiteres Ziel. ':'')+'Bis '+title(next.ziel)+' fehlen '+fmt(next.gap)+' '+unit+'.' : 'Der Meilenstand reicht für jedes einzelne Ziel.';
    $('count').textContent = covered.length+' von '+list.length+' Zielen für '+(adults+children)+' Personen'+(extra?' im Test':'');
    box.innerHTML=list.map(({ziel,needed,gap,taxes,months,fresh},i)=>{
      const pct=Math.floor((needed-gap)/needed*100);
      const time=months===1?'1 Monat':fmt(months)+' Monate';
      return `<article class="${fresh?'new':gap?'open':'ready'}">
        <div class="${image(ziel)}"><span>${fresh?'✓ Neu im Test':gap?pct+' % gesammelt':'✓ Meilen reichen'}</span></div>
        <div class="info"><h3>${title(ziel)}</h3><b>${fmt(needed)} ${unit}</b>
        <div>${economy?'Zuzahlung noch offen':'+ ca. '+fmt(taxes)+' € für alle'}</div>
        <progress value="${needed-gap}" max="${needed}" aria-label="Gesammelt für ${title(ziel)}"></progress>
        <strong>${gap?'Noch '+fmt(gap)+' '+unit:fmt(total-needed)+' '+unit+' übrig'}</strong>
        <div>${!gap?'Meilenbedarf gedeckt':Number.isFinite(months)?'Sammelzeit ca. '+time:monthlyPoints?'Mehr als 100 Jahre':'Keine laufende Sammelrate'}</div>
        <button type="button" data-plan="${i}">${extra?'Mit echtem Stand planen':'Reise planen'}</button></div></article>`;
    }).join('');
  }
  $('quick-result').onclick = e=>{
    const row=list[e.target.dataset.plan];
    if(!row)return;
    const url=new URL('/rechner/',location.origin);
    const programm=$('programm').value;
    url.search=new URLSearchParams({ziel:row.ziel,klasse:$('klasse').value,programm,reisezeit:$('season').value,erwachsene:num('adults'),kinder:num('kids')});
    try {
      url.hash='plan-'+crypto.randomUUID();
      sessionStorage.setItem(url.hash.slice(1),JSON.stringify({program:programm,nativePoints:num('balance'),sourcePoints:0,monthlyPoints:num('monthly')}));
      location.assign(url.href);
    } catch { e.target.textContent='Bitte Werte im Familienrechner manuell eingeben'; }
  };
  $('flight-form').onsubmit=e=>e.preventDefault();
  $('flight-form').oninput=e=>{
    if(e.target.id==='slider') $('balance').value=e.target.value;
    if(e.target.id==='programm') $('balance').value=$('monthly').value=0;
    if(['balance','slider','programm'].includes(e.target.id))extra=false;
    render();
  };
  $('edit').onclick=()=>{
    const field=$('balance');
    if(!field.hidden && !field.reportValidity())return;
    field.hidden=!field.hidden;
    $('edit').textContent=field.hidden?'Genau eingeben':'Fertig';
    if(!field.hidden){extra=false;render();field.focus();field.select();}
  };
  $('plus').onclick=()=>{extra=!extra;render();};
  for(const [id,d] of [['prev',-1],['next',1]]) $(id).onclick=()=>{
    focus=list[(list.findIndex(r=>r.ziel===focus)+list.length+d)%list.length].ziel;show();
  };
  if (/^#range-[0-9a-f-]{36}$/.test(location.hash)) {
    try {
      const values=JSON.parse(sessionStorage.getItem(location.hash.slice(1)));
      if(values) for(const key of ['balance','adults','kids','programm','klasse']) $(key).value=values[key];
      if($('programm').value!=='Miles & More') $('monthly').value='0';
    } catch {}
  }
  render();
})();
