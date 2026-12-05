(() => {
  const DEAL_TIME_ZONE = 'Europe/Berlin';

  function getIsoDateInTimeZone(date, timeZone) {
    const parts = {};

    new Intl.DateTimeFormat('de-DE', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date).forEach(({ type, value }) => {
      if (type !== 'literal') parts[type] = value;
    });

    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function initDealStatus() {
    const cards = Array.from(document.querySelectorAll('[data-deal-card]'));
    const activeCount = document.querySelector('[data-active-deal-count]');
    const todayInGermany = getIsoDateInTimeZone(new Date(), DEAL_TIME_ZONE);
    const currentGrid = document.querySelector('[data-current-deal-grid]');
    const archiveGrid = document.querySelector('[data-archive-deal-grid]');
    const upcomingGrid = document.querySelector('[data-upcoming-deal-grid]');
    let activeDeals = 0;
    let activeHomeDeals = 0;

    function setStatus(status, label) {
      if (!status) return;
      if (status.lastChild && status.lastChild.nodeType === 3) {
        status.lastChild.textContent = label;
      } else {
        status.append(document.createTextNode(label));
      }
    }

    cards.forEach((card) => {
      const { expires, expiresDisplay, starts, startsDisplay } = card.dataset;
      const status = card.querySelector('[data-deal-status]');
      const cta = card.querySelector('[data-deal-cta]');
      const expired = card.hasAttribute('data-deal-archived') || Boolean(expires && todayInGermany > expires);
      const upcoming = !expired && Boolean(starts && todayInGermany < starts);
      const home = card.hasAttribute('data-hide-inactive');
      card.classList.toggle('is-expired', expired);
      if (home) {
        card.hidden = expired || upcoming;
        if (card.hidden) card.style.display = 'none';
        else { card.style.removeProperty('display'); activeHomeDeals += 1; }
      }
      if (expired) {
        setStatus(status, expiresDisplay ? `Abgelaufen am ${expiresDisplay}` : 'Abgelaufen');
        if (cta) {
          cta.removeAttribute('href');
          cta.removeAttribute('target');
          cta.setAttribute('aria-disabled', 'true');
          cta.textContent = 'Angebot abgelaufen';
        }
        if (!home && archiveGrid && card.parentElement !== archiveGrid) archiveGrid.append(card);
      } else if (upcoming) {
        setStatus(status, `Startet am ${startsDisplay || starts}`);
        if (!home && upcomingGrid && card.parentElement !== upcomingGrid) upcomingGrid.append(card);
      } else {
        setStatus(status, expires ? `Aktiv bis ${expiresDisplay || expires}` : 'Ohne festes Enddatum · Bedingungen prüfen');
        activeDeals += 1;
        if (!home && currentGrid && card.parentElement !== currentGrid) currentGrid.append(card);
      }
    });

    const legacyGrid = !currentGrid && document.querySelector('.deal-grid');
    if (legacyGrid) {
      const offers = Array.from(legacyGrid.querySelectorAll(':scope > [data-deal-card]'));
      legacyGrid.append(...offers.filter(card => !card.classList.contains('is-expired')), ...offers.filter(card => card.classList.contains('is-expired')));
    }

    function toggleEmpty(selector, empty) {
      const element = document.querySelector(selector);
      if (element) element.hidden = !empty;
    }
    toggleEmpty('[data-home-deals-empty]', activeHomeDeals === 0);
    toggleEmpty('[data-current-deals-empty]', !currentGrid || !currentGrid.querySelector('[data-deal-card]'));
    toggleEmpty('[data-archive-deals-empty]', !archiveGrid || !archiveGrid.querySelector('[data-deal-card]'));
    const upcomingSection = document.querySelector('[data-upcoming-deals-section]');
    if (upcomingSection) upcomingSection.hidden = !upcomingGrid || !upcomingGrid.querySelector('[data-deal-card]');

    document.querySelectorAll('[data-deal-comparison]').forEach((comparison) => {
      const expires = comparison.dataset.comparisonExpires;
      if (!expires || todayInGermany <= expires) return;

      const heading = comparison.querySelector('[data-comparison-heading]');
      const text = comparison.querySelector('[data-comparison-text]');
      const link = comparison.querySelector('[data-comparison-link]');
      if (heading && comparison.dataset.expiredHeading) heading.textContent = comparison.dataset.expiredHeading;
      if (text && comparison.dataset.expiredText) text.textContent = comparison.dataset.expiredText;
      if (link && comparison.dataset.expiredUrl && comparison.dataset.expiredLabel) {
        link.setAttribute('href', comparison.dataset.expiredUrl);
        link.textContent = comparison.dataset.expiredLabel;
      }
    });

    if (activeCount) activeCount.textContent = String(activeDeals);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDealStatus);
  } else {
    initDealStatus();
  }
})();
