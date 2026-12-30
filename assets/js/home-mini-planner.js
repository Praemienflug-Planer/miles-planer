(() => {
  const form = document.getElementById('home-mini-planner');
  if (!form) return;
  const fields = form.elements;
  const output = document.getElementById('home-mini-output');
  const detail = document.getElementById('home-mini-detail');
  const format = n => n.toLocaleString('de-DE');
  const slider = document.getElementById('mini-range');
  const more = document.getElementById('open-range');
  const keys = ['Dubai','Japan','Malediven','Südafrika','Thailand','USA East','USA West'];
  const status = document.getElementById('mini-status');
  const targetName = document.getElementById('mini-place');
  const route = document.getElementById('mini-route');
  let previousProgram = fields.programm.value;
  function render() {
    syncEconomy(fields.programm, fields.klasse);
    const adults = Number(fields.erwachsene.value), children = Number(fields.kinder.value);
    const valid = Number.isInteger(adults) && Number.isInteger(children) && adults >= 1 && children >= 0 && adults + children >= 2 && adults + children <= 8;
    fields.kinder.setCustomValidity(valid ? '' : 'Bitte insgesamt 2 bis 8 Reisende wählen.');
    if(previousProgram!==fields.programm.value) slider.value='0';
    previousProgram=fields.programm.value;
    const balance=Number(slider.value);
    slider.style.setProperty('--pos',balance/10000+'%');
    const unit = fields.programm.value === 'Avios' ? 'Avios' : 'Meilen';
    document.getElementById('mini-total').textContent=format(balance)+' '+unit;
    status.textContent='Bitte Auswahl im Schnellcheck prüfen.';
    targetName.textContent=fields.ziel.selectedOptions[0].textContent;
    document.getElementById('mini-pic').className='pic p'+keys.indexOf(fields.ziel.value);
    route.textContent='';
    if (!valid) { output.textContent = 'Bitte 2–8 Reisende wählen'; detail.textContent = 'Mindestens ein Erwachsener.'; return; }
    const rate = window.MILES_PLANNER_AWARD_RATES?.rates?.find(r => r.ziel === fields.ziel.value && r.klasse === fields.klasse.value && r.programm === fields.programm.value);
    const now = new Date();
    const result = window.FamilyPlanner?.calculate({
      adults, children, program: fields.programm.value, season: 'Ferien',
      month: now.getMonth() + 1, year: now.getFullYear(),
      nativePoints: 0, sourcePoints: 0, monthlyPoints: 0, bonus: 0, cashPp: 0, taxesPp: 0
    }, rate, now);
    if (!result || result.error) { output.textContent = 'Im vollständigen Rechner prüfen'; detail.textContent = 'Für diese Auswahl ist keine Vorschau verfügbar.'; return; }
    const [best, realistic, conservative] = result.rows;
    route.textContent=(adults+children)+' Personen · '+fields.klasse.selectedOptions[0].textContent+' · Hin und zurück';
    slider.setAttribute("aria-valuetext",format(balance)+" "+unit);
    document.querySelector(".home-range").style.setProperty("--flown",Math.min(100,balance/realistic.needed*100)+"%");
    const delta=realistic.needed-balance;
    status.textContent=delta>0?'Noch '+format(delta)+' '+unit+' bis zum Ziel.':'Bedarf gedeckt · '+format(-delta)+' '+unit+' übrig.';
    output.textContent = format(realistic.needed) + ' ' + unit;
    detail.textContent = (best.needed === conservative.needed
      ? 'Partner-Tabelle als Richtwert. Dynamische Preise können abweichen.'
      : 'Planungsspanne: ' + format(best.needed) + '–' + format(conservative.needed) + ' ' + unit + '.') +
      (result.childDiscount ? ' Kinderermäßigung als Annahme berücksichtigt.' : '');
  }
  slider.addEventListener('input',render);
  more.addEventListener('click',e=>{
    if(!form.reportValidity()){e.preventDefault();return;}
    try {
      const key='range-'+crypto.randomUUID();
      sessionStorage.setItem(key,JSON.stringify({balance:slider.value,adults:fields.erwachsene.value,kids:fields.kinder.value,programm:fields.programm.value,klasse:fields.klasse.value}));
      more.hash=key;
    } catch { more.hash=''; }
  });
  form.addEventListener('change', render);
  form.addEventListener('input', render);
  form.addEventListener('submit', event => {
    event.preventDefault();
    render();
    if (!form.reportValidity()) return;
    const target = new URL(form.action);
    target.search = new URLSearchParams(new FormData(form));
    window.location.assign(target.href); });
  render();
})();


