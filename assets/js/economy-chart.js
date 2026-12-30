// Europa, hin und zurück. https://www.miles-and-more.com/content/dam/mmg/touchpoint/web/pdf/Flight_Awards_EN.pdf (03.03.2026)
(() => {
  const chart = {Dubai:42000, Japan:75000, Malediven:50000, Südafrika:50000, Thailand:85000, 'USA East':50000, 'USA West':50000};
  const rates = window.MILES_PLANNER_AWARD_RATES.rates;
  for (const [ziel,miles] of Object.entries(chart)) {
    rates.push({ziel, programm:'Miles & More', klasse:'Economy', seasonFactorMode:'miles-only',
      faktorFerien:1, faktorHauptsaison:1, faktorNebensaison:1,
      bestMilesRtPp:miles, realMilesRtPp:miles, consMilesRtPp:miles, cashPp:null, realTaxesRtPp:null});
  }
  window.syncEconomy = (program, cabin) => {
    const option = cabin.querySelector('option[value="Economy"]');
    option.disabled = program.value !== 'Miles & More';
    if (option.disabled && cabin.value === 'Economy') cabin.value = 'Premium Economy';
    option.textContent = option.disabled ? 'Economy (nur Miles & More)' : 'Economy';
  };
})();
