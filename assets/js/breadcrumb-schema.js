(() => {
  const BASE_PATH = '';
  const SITE_ORIGIN = 'https://praemienflug-planer.de';
  const HOME_NAME = 'Prämienflug-Planer';

  const explicitLabels = new Map([
    ['/', HOME_NAME],
    ['/rechner/', 'Prämienflug-Rechner'],
    ['/meilen-sammeln/', 'Meilen sammeln'],
    ['/meilen-sammeln/anfaenger/', 'Meilen sammeln für Anfänger'],
    ['/meilen-sammeln/payback/', 'PAYBACK Punkte sammeln'],
    ['/meilen-sammeln/payback-punkte-miles-and-more/', 'PAYBACK Punkte zu Miles & More übertragen'],
    ['/meilen-sammeln/miles-and-more/', 'Miles & More Meilen sammeln'],
    ['/meilen-sammeln/amex/', 'Amex Membership Rewards sammeln'],
    ['/meilen-sammeln/amex-kreditkarten/', 'Amex Kreditkarten'],
    ['/meilen-sammeln/miles-and-more-kreditkarte/', 'Miles & More Kreditkarte'],
    ['/meilen-sammeln/wunschgutschein/', 'Wunschgutschein Punkte sammeln'],
    ['/meilen-sammeln/zeitschriftenabo/', 'Zeitschriftenabo-Meilen sammeln'],
    ['/amex-oder-payback/', 'Amex oder PAYBACK?'],
    ['/amex-meilen-umrechnen/', 'Amex Punkte in Meilen umrechnen'],
    ['/meilen-thailand/', 'Thailand mit Meilen'],
    ['/meilen-new-york/', 'New York mit Meilen'],
    ['/florida-mit-meilen/', 'Florida mit Meilen'],
    ['/meilen-business-class/', 'Business Class mit Meilen'],
    ['/vier-praemienflug-plaetze-finden/', '4 Prämienflug-Plätze finden'],
    ['/praemienflug-steuern-gebuehren/', 'Prämienflug Steuern & Gebühren'],
    ['/business-class-mit-kindern/', 'Business Class mit Kindern'],
    ['/premium-economy-mit-kindern/', 'Premium Economy mit Kindern'],
    ['/business-class-familie-meilen/', 'Business Class für Familien mit Meilen'],
    ['/premium-economy-oder-business-class/', 'Premium Economy oder Business Class?'],
    ['/meilen-sammeln-familie/', 'Meilen sammeln als Familie'],
    ['/payback-punkte-sammeln-familie/', 'PAYBACK Punkte sammeln als Familie'],
    ['/tools/', 'Tools'],
    ['/reiseziele/', 'Reiseziele und Erfahrungsberichte'],
    ['/erfahrungsberichte/lufthansa-business-class-valencia-duesseldorf/', 'Lufthansa Business Class ab Valencia'],
    ['/faq/', 'FAQ'],
    ['/ueber-das-projekt/', 'Über das Projekt'],
    ['/kontakt.html', 'Kontakt'],
    ['/impressum.html', 'Impressum'],
    ['/datenschutz.html', 'Datenschutz'],
    ['/transparenz.html', 'Transparenz']
  ]);

  const categoryRoutes = [
    { prefix: '/meilen-sammeln/payback-mallorca/', name: 'Reiseziele', path: '/reiseziele/' },
    { prefix: '/meilen-thailand/', name: 'Reiseziele', path: '/reiseziele/' },
    { prefix: '/meilen-new-york/', name: 'Reiseziele', path: '/reiseziele/' },
    { prefix: '/meilen-new-york-osterferien-2027/', name: 'Reiseziele', path: '/reiseziele/' },
    { prefix: '/florida-mit-meilen/', name: 'Reiseziele', path: '/reiseziele/' },
    { prefix: '/erfahrungsberichte/', name: 'Reiseziele', path: '/reiseziele/' },
    { prefix: '/meilen-sammeln/', name: 'Meilen sammeln', path: '/meilen-sammeln/' },
    { prefix: '/amex-oder-payback/', name: 'Meilen sammeln', path: '/meilen-sammeln/' },
    { prefix: '/amex-meilen-umrechnen/', name: 'Rechner', path: '/tools/' },
    { prefix: '/meilen-business-class/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/vier-praemienflug-plaetze-finden/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/praemienflug-steuern-gebuehren/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/business-class-mit-kindern/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/premium-economy-mit-kindern/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/business-class-familie-meilen/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/premium-economy-oder-business-class/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/meilen-sammeln-familie/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/miles-and-more-meilenpooling-familie/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/childs-award-flight-kinder-meilen/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/meilen-fuer-familienmitglieder-einloesen/', name: 'Reiseplanung', path: '/praemienfluege-familie/' },
    { prefix: '/payback-punkte-sammeln-familie/', name: 'Reiseplanung', path: '/praemienfluege-familie/' }

  ];

  function stripBase(pathname) {
    let path = pathname || '/';
    if (BASE_PATH && path.startsWith(BASE_PATH)) path = path.slice(BASE_PATH.length) || '/';
    path = path.replace(/\/index\.html$/, '/');
    if (!path.endsWith('/') && !path.endsWith('.html')) path += '/';
    return path;
  }

  function absoluteUrl(path) {
    if (path === '/') return `${SITE_ORIGIN}/`;
    return `${SITE_ORIGIN}${path}`;
  }

  function humanize(path) {
    const clean = path.replace(/^\//, '').replace(/\/$/, '').replace(/\.html$/, '');
    if (!clean) return HOME_NAME;
    return clean
      .split('/')
      .pop()
      .split('-')
      .filter(Boolean)
      .map(part => {
        const lower = part.toLowerCase();
        const special = { amex: 'Amex', payback: 'PAYBACK', miles: 'Miles', more: 'More', faq: 'FAQ', new: 'New', york: 'York' };
        return special[lower] || part.charAt(0).toUpperCase() + part.slice(1);
      })
      .join(' ');
  }

  function labelFor(path) {
    return explicitLabels.get(path) || humanize(path);
  }

  function buildBreadcrumbs(path) {
    const items = [{ name: HOME_NAME, path: '/' }];
    if (path === '/') return items;

    const category = categoryRoutes.find(route => path.startsWith(route.prefix) && path !== route.path);
    if (category) items.push({ name: category.name, path: category.path });

    if (!category && path.startsWith('/meilen-sammeln/') && path !== '/meilen-sammeln/' && !items.some(item => item.path === '/meilen-sammeln/')) {
      items.push({ name: 'Meilen sammeln', path: '/meilen-sammeln/' });
    }

    items.push({ name: labelFor(path), path });
    return items.filter((item, index, arr) => arr.findIndex(other => other.path === item.path) === index);
  }

  function pageAlreadyHasBreadcrumbSchema() {
    if (document.querySelector('script[data-schema="breadcrumb"]')) return true;
    return Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
      .some((script) => script.textContent && script.textContent.includes('"BreadcrumbList"'));
  }

  function injectBreadcrumbSchema() {
    if (pageAlreadyHasBreadcrumbSchema()) return;
    const path = stripBase(window.location.pathname);
    const breadcrumbs = buildBreadcrumbs(path);
    if (breadcrumbs.length < 2) return;

    const schema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: absoluteUrl(item.path)
      }))
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.schema = 'breadcrumb';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }

  injectBreadcrumbSchema();
})();
