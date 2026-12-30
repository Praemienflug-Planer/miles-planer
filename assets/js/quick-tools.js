(() => {
  const form = document.getElementById('quick-form');
  const box = document.getElementById('quick-result');
  const val = key => form.elements.namedItem(key).value;
  const n = key => Number(val(key));
  const fmt = number => number.toLocaleString('de-DE',{maximumFractionDigits:2});
  const names = {'USA East':'USA Ostküste','USA West':'USA Westküste'};
  const plans = [];
  function button(label, params, balances) {
    const index = plans.push({params, balances}) - 1;
    return '<button type="button" data-choice="'+index+'">'+label+' ↗</button>';
  }
  box.addEventListener('click', event => {
    const plan = plans[event.target.dataset.choice];
    if (!plan) return;
    const url = new URL('/rechner/',location.origin);
    url.search = new URLSearchParams(plan.params);
    try {
      url.hash = 'plan-' + crypto.randomUUID();
      sessionStorage.setItem(url.hash.slice(1), JSON.stringify({program:plan.params.programm, ...plan.balances}));
      location.assign(url.href);
    } catch { box.textContent = 'Übernahme im Browser nicht möglich. Bitte trage die Werte im Familienrechner von Hand ein.'; }
  });
  function render() {
    plans.length = 0;
    if (!form.checkValidity()) { box.textContent = 'Bitte fülle alle Felder mit gültigen Zahlen aus.'; return; }
    if (form.closest('#quick-value')) {
      const net = Math.round((n('cash')-n('tax'))*100);
      box.innerHTML = '<strong>'+fmt(net/n('miles'))+' Cent pro Meile</strong>' +
        (net > 0 ? fmt(net/100)+' € weniger zu zahlen, vor Bewertung der Meilen.' : net === 0 ? 'Gleicher Geldbetrag trotz Meileneinsatz.' : 'Das Kaufticket kostet '+fmt(-net/100)+' € weniger als die Zuzahlung.');
      return;
    }
    if (form.closest('#quick-collect')) {
      const monthly = Math.floor((Math.round(n('daily')*100)+Math.round(n('fixed')*100))*Math.round(n('rate')*100)/1000000)+n('extras');
      const programs = val('currency') === 'PAYBACK' ? ['Miles & More'] : ['Avios','Flying Blue','KrisFlyer'];
      box.innerHTML = '<strong>'+fmt(12*monthly)+' '+val('currency')+' Punkte pro Jahr</strong>'+fmt(monthly)+' Punkte pro Monat. Bei der Übernahme starten die vorhandenen Guthaben bei null.<br>'+
        programs.map(programm => button('Mit '+programm+' planen',{programm},{monthlyPoints:monthly,nativePoints:0,sourcePoints:0})).join(' ');
      return;
    }
  }
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('input',render);
  form.addEventListener('change',e=>{
    if (e.target.tagName !== 'SELECT') return;
    if(e.target.id==='currency') for(const id of ['rate','extras']) document.getElementById(id).value=0;
    render();
  });
  render();
})();

