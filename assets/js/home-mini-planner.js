(() => {
  const form = document.getElementById('home-mini-planner');
  if (!form) return;
  const fields = form.elements;
  const output = document.getElementById('home-mini-output');
  const detail = document.getElementById('home-mini-detail');
  const format = n => n.toLocaleString('de-DE');
  function render() {
    const adults = Number(fields.erwachsene.value), children = Number(fields.kinder.value);
    const valid = Number.isInteger(adults) && Number.isInteger(children) && adults >= 1 && children >= 0 && adults + children >= 2 && adults + children <= 8;
    fields.kinder.setCustomValidity(valid ? '' : 'Bitte insgesamt 2 bis 8 Reisende wählen.');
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
    const unit = fields.programm.value === 'Avios' ? 'Avios' : 'Meilen';
    output.textContent = format(realistic.needed) + ' ' + unit;
    detail.textContent = (best.needed === conservative.needed
      ? 'Chart-Planungswert (tatsächlicher Preis kann abweichen).'
      : 'Planungsspanne: ' + format(best.needed) + '–' + format(conservative.needed) + ' ' + unit + '.') +
      (result.childDiscount ? ' Kinderermäßigung als Annahme berücksichtigt.' : '');
  }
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

