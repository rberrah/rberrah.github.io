<script>
  import 'katex/dist/katex.min.css';
  // Polices auto-hebergees : aucune requete a Google Fonts.
  import '@fontsource-variable/source-serif-4';
  import '@fontsource-variable/inter';
  import '@fontsource-variable/jetbrains-mono';
  import '#lib/styles/theme.css';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';
  import { BookOpen, FlaskConical, Blocks, ChartNoAxesCombined, Library, ChevronDown } from '@lucide/svelte';
  import { resolve } from '$app/paths';
  const base = resolve('/').replace(/\/$/, '');
  import { page } from '$app/state';
  import { afterNavigate } from '$app/navigation';
  import { countPage } from '#lib/analytics.js';
  import LanguageToggle from '#lib/components/LanguageToggle.svelte';
  import ecosystem from '#lib/content/ecosystem.json';
  import { ui } from '#lib/i18n/translations.js';
  import { language } from '#lib/stores/language.js';
  import { alternateUrl, canonicalUrl, routePath, LICENSE_LABEL, LICENSE_URL, SITE_ORIGIN } from '#lib/site.js';
  let { children } = $props();

  afterNavigate(({ shallow }) => {
    if (shallow) return;

    // The initial navigation event can have a null route on prerendered pages.
    const route = page.status === 200 ? page.route.id : null;
    // Chapter pages count only after resolving a slug from the public catalogue.
    if (route === '/chapitres/[slug]') return;
    countPage(route && !route.includes('[') && !['/qa', '/slides', '/chapitres/etat-equilibre'].includes(route)
      ? `/pharmacometrie${route === '/' ? '/' : `${route}/`}` : null);
  });

  let copy = $derived(ui($language));
  let links = $derived([
    { href: '/', key: 'home', label: copy.nav.home, external: false },
    { href: '/chapitres', key: 'course', label: copy.nav.course, external: false },
    { href: '/game', key: 'game', label: 'PMx Game', external: false },
    { href: '/exemple', key: 'example', label: copy.nav.example, external: false },
    { href: '/exercices', key: 'exercises', label: copy.nav.exercises, external: false },
    { href: '/tdm', key: 'tdm', label: copy.nav.tdm, external: false },
    { href: '/cibles-tdm', key: 'tdm-targets', label: $language === 'en' ? 'Therapeutic target guide' : 'Guide des cibles thérapeutiques', external: false },
    { href: '/ml', key: 'ml', label: $language === 'en' ? 'ML for TDM' : 'ML pour le TDM', external: false },
    { href: '/translator', key: 'translator', label: $language === 'en' ? 'Model Translator' : 'Traducteur de modèles', external: false },
    { href: '/pk', key: 'pk', label: $language === 'en' ? 'PK Builder' : 'Atelier PK', external: false },
    { href: '/pd', key: 'pd', label: $language === 'en' ? 'PD Builder' : 'Atelier PD', external: false },
    { href: '/covariates', key: 'covariates', label: $language === 'en' ? 'Covariates' : 'Covariables', external: false },
    { href: '/ddi', key: 'ddi', label: $language === 'en' ? 'DDI Builder' : 'Atelier DDI', external: false },
    { href: '/advanced', key: 'advanced', label: $language === 'en' ? 'Advanced Builder' : 'Modélisation avancée', external: false },
    { href: '/playground', key: 'playground', label: copy.nav.playground, external: false },
    { href: '/glossaire', key: 'glossary', label: copy.nav.glossary, external: false },
    { href: '/domaines', key: 'cross-domains', label: $language === 'en' ? 'Omics to PK/PD lessons' : 'Cours Omics vers PK/PD', external: false },
    ...ecosystem.map(item=>({href:item.url.replace('https://rberrah.github.io',SITE_ORIGIN)+(item.localized?'?lang='+$language:''),key:item.key==='overview'?'ecosystem':item.key==='omics'?'multiomics':item.key,label:item[$language==='en'?'en':'fr'],external:true})),
    { href: '/recherche', key: 'search', label: $language === 'en' ? 'Search' : 'Recherche', external: false },
    { href: '/ressources-outils', key: 'useful-tools', label: $language === 'en' ? 'Other useful tools' : 'Autres outils utiles', external: false },
    { href: '/references', key: 'references', label: $language === 'en' ? 'References' : 'Références', external: false },
    { href: '/actualites', key: 'news', label: $language === 'en' ? 'What’s new' : 'Actualités', external: false },
    { href: '/a-propos', key: 'about', label: $language === 'en' ? 'About PMx Explain' : 'À propos de PMx Explain', external: false },
    { href: 'https://tdmhub.shinyapps.io/TacDDI/', key: 'tacddi-app', label: 'TacDDI ↗', external: true },
    { href: 'https://tdmhub.shinyapps.io/MissedDoseApp/', key: 'misseddose-app', label: 'MissedDose ↗', external: true },
    { href: `${SITE_ORIGIN}/tools/`, key: 'other-tools', label: $language === 'en' ? 'Other tools' : 'Autres outils', external: true },
    { href: `${SITE_ORIGIN}/`, key: 'main-site', label: 'Racym Berrah ↗', external: true }
  ]);
  let groups = $derived([
    { key: 'learn', label: $language === 'en' ? 'Learn' : 'Apprendre', icon: BookOpen, keys: ['game', 'course', 'example', 'exercises', 'cross-domains'] },
    { key: 'explore', label: $language === 'en' ? 'Explore' : 'Explorer', icon: Blocks, keys: ['translator', 'pk', 'pd', 'covariates', 'ddi', 'advanced'] },
    { key: 'simulate', label: $language === 'en' ? 'Simulate' : 'Simuler', icon: FlaskConical, keys: ['laboratories', 'playground'] },
    { key: 'analyze', label: $language === 'en' ? 'Analyze' : 'Analyser', icon: ChartNoAxesCombined, keys: ['tdm', 'tdm-targets', 'ml', 'tacddi-app', 'misseddose-app', 'other-tools'] },
    { key: 'connections', label: $language === 'en' ? 'Ecosystem' : 'Écosystème', icon: Library, keys: ecosystem.map(item=>item.key==='overview'?'ecosystem':item.key==='omics'?'multiomics':item.key) },
    { key: 'resources', label: $language === 'en' ? 'Resources' : 'Ressources', icon: Library, keys: ['news', 'search', 'glossary', 'references', 'useful-tools', 'about', 'main-site'] }
  ]);
  let objectiveLinks = $derived([...links, { href: '/laboratoires', key: 'laboratories', label: $language === 'en' ? 'Animated laboratories' : 'Laboratoires animés', external: false }]);
  /** @type {HTMLElement | undefined} */
  let navigation = $state();
  function closeNavigation() {
    menuOpen = false;
    navigation?.querySelectorAll('details[open]').forEach((item) => item.removeAttribute('open'));
  }

  let menuOpen = $state(false);
  const isActive = (/** @type {string} */ href) => {
    if (/^https?:/.test(href)) return false;
    const path = page.url.pathname.replace(/\/lego\/?$/, '/advanced/').replace(/\/interactions\/?$/, '/ddi/').replace(/\/pharmacodynamie\/?$/, '/pd/');
    return href === '/' ? path === `${base}/` : path.startsWith(`${base}${href}/`) || path === `${base}${href}`;
  };

  // Sans ceci, un lecteur d'écran prononce l'anglais avec une voix française — et les moteurs
  // indexent la mauvaise langue. Le document est en français par défaut (app.html).
  $effect(() => {
    document.documentElement.lang = $language === 'en' ? 'en' : 'fr';
  });

  // URL canonique ABSOLUE, dérivée du seul chemin de route : aucune valeur lue dans le
  // navigateur, donc identique au prérendu et après hydratation.
  let canonical = $derived(routePath(page.url.pathname)==='/ecosystem/'?`${SITE_ORIGIN}/ecosystem/`:canonicalUrl(page.url.pathname));
  // Distinct titles for top-level indexable sections; chapter pages retain their
  // specific titles from /chapitres/[slug]/+page.svelte.
  /** @type {Record<string, { fr: string, en: string }>} */
  const sectionTitles = {
    '/': { fr: 'PMx Explain — Cours interactif de pharmacométrie et PK/PD', en: 'PMx Explain — Interactive pharmacometrics and PK/PD course' },
    '/chapitres/': { fr: 'Cours de pharmacométrie : chapitres et parcours — PMx Explain', en: 'Pharmacometrics course: chapters and learning paths — PMx Explain' },
    '/exemple/': { fr: 'Exemples de modèles PK/PD — PMx Explain', en: 'PK/PD model examples — PMx Explain' },
    '/exercices/': { fr: 'Exercices de pharmacométrie et PK/PD — PMx Explain', en: 'Pharmacometrics and PK/PD exercises — PMx Explain' },
    '/tdm/': { fr: 'Suivi thérapeutique et MIPD — PMx Explain', en: 'Therapeutic drug monitoring and MIPD — PMx Explain' },
    '/cibles-tdm/': { fr: 'Cibles thérapeutiques et référentiel TDM — PMx Explain', en: 'TDM therapeutic targets reference — PMx Explain' },
    '/ml/': { fr: 'Machine learning et pharmacométrie — PMx Explain', en: 'Machine learning and pharmacometrics — PMx Explain' },
    '/pk/': { fr: 'Modèles pharmacocinétiques — PMx Explain', en: 'Pharmacokinetic models — PMx Explain' },
    '/pd/': { fr: 'Modèles pharmacodynamiques — PMx Explain', en: 'Pharmacodynamic models — PMx Explain' },
    '/ddi/': { fr: 'Interactions médicamenteuses et PK — PMx Explain', en: 'Drug interactions and PK — PMx Explain' },
    '/translator/': { fr: 'Traduction des modèles pharmacométriques — PMx Explain', en: 'Pharmacometrics model translation — PMx Explain' },
    '/glossaire/': { fr: 'Glossaire de pharmacométrie — PMx Explain', en: 'Pharmacometrics glossary — PMx Explain' },
    '/actualites/': { fr: 'Actualités et mises à jour — PMx Explain', en: 'News and updates — PMx Explain' },
    '/ressources-outils/': { fr: 'Autres outils utiles — PMx Explain', en: 'Other useful tools — PMx Explain' },
    '/references/': { fr: 'Références scientifiques PK/PD — PMx Explain', en: 'Scientific PK/PD references — PMx Explain' },
    '/ecosystem/': { fr: 'Écosystème des outils PK/PD — PMx Explain', en: 'PK/PD research ecosystem — PMx Explain' },
    '/domaines/': { fr: 'Des données omiques à la pharmacométrie — PMx Explain', en: 'From omics data to pharmacometrics — PMx Explain' }
  };
  let sectionTitle = $derived(sectionTitles[routePath(page.url.pathname)]?.[$language === 'en' ? 'en' : 'fr'] ?? 'PMx Explain');
  // Les alternances de langue des CHAPITRES sont posées par la route de chapitre, qui
  // seule sait si la traduction anglaise existe. Ici : toutes les autres pages, dont
  // l'interface est traduite intégralement.
  let isChapterRoute = $derived(page.route.id === '/chapitres/[slug]');
</script>

<svelte:window
  onclick={(event) => {
    if (navigation && event.target instanceof Node && !navigation.contains(event.target) && !(event.target instanceof Element && event.target.closest('.burger'))) closeNavigation();
  }}
  onkeydown={(event) => {
    if (event.key === 'Escape') {
      const summary = navigation?.querySelector('details[open] summary');

      if (summary instanceof HTMLElement) summary.focus();

      closeNavigation();
    }
  }}
></svelte:window>

<svelte:head>
  <title>{sectionTitle}</title>
  <link rel="canonical" href={canonical} />
  {#if !isChapterRoute}
    <link rel="alternate" hreflang="fr" href={canonical} />
    <link rel="alternate" hreflang="en" href={alternateUrl(canonical)} />
    <link rel="alternate" hreflang="x-default" href={canonical} />
  {/if}
</svelte:head>

<a class="skip-link" href="#main-content">{$language === 'en' ? 'Skip to content' : 'Aller au contenu'}</a>
<div class="app">
  <header data-testid="site-header">
    <a class="logo" href={`${base}/`} data-testid="logo-link">
      <span class="mark">Pk</span>
      <span class="word">PMx <em>Explain</em></span>
    </a>

    <button
      class="burger"
      aria-label="Menu"
      aria-expanded={menuOpen}
      aria-controls="site-nav"
      onclick={() => menuOpen = !menuOpen}
      data-testid="nav-toggle"
    ><span></span><span></span><span></span></button>

    <nav
      id="site-nav"
      bind:this={navigation}
      class:open={menuOpen}
      aria-label={copy.nav.primary}
    >
      {#each groups as group}
        <details
          class="goal"
          name="site-objective"
          data-testid={`goal-${group.key}`}
        >
          <summary
            class:active={objectiveLinks.some((link) => group.keys.includes(link.key) && isActive(link.href))}
          >
            <group.icon size={16} />
            {group.label}
            <ChevronDown size={13} />
          </summary>

          <div class="goal-links">
            {#each group.keys as key}
              {@const link = objectiveLinks.find((item) => item.key === key)}{#if link}
                <a
                  class:active={isActive(link.href)}
                  aria-current={isActive(link.href) ? 'page' : undefined}
                  href={link.external ? link.href : link.key === 'game' ? `${base}/game/?lang=${$language}` : `${base}${link.href}`}
                  data-sveltekit-reload={link.key === 'game' ? '' : undefined}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  onclick={closeNavigation}
                  data-testid={`nav-${link.key}`}
                >{link.label}</a>
              {/if}
            {/each}
          </div>
        </details>
      {/each}
      <div class="tools">
        <LanguageToggle />
        <ThemeToggle />
      </div>
    </nav>
  </header>

  <main id="main-content">
    {@render children()}
  </main>

  <footer>
    <span>
      {copy.footer.licenseIntro}
      <a href={LICENSE_URL} target="_blank" rel="license noopener noreferrer">{LICENSE_LABEL}</a>
      {copy.footer.licenseOutro}
    </span>
    <span class="muted">
      {copy.footer.author} ·
      <a href={copy.footer.reportUrl} target="_blank" rel="noopener noreferrer">{copy.footer.report}</a>
    </span>
    <span class="muted">{copy.footer.built} · <a href={`${base}/confidentialite/`}>{$language === 'en' ? 'Privacy' : 'Confidentialité'}</a> · <a href={`${SITE_ORIGIN}/`} target="_blank" rel="noopener noreferrer">Racym Berrah ↗</a></span>
  </footer>

  <div class="disclaimer" data-testid="educational-disclaimer" role="note">
    {copy.footer.disclaimer}
  </div>
</div>

<style>
  .app { min-height: 100vh; display: flex; flex-direction: column; }
  header {
    display: flex; align-items: center; justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-3) var(--space-6);
    min-height: var(--header-h);
    position: sticky; top: 0; z-index: 50;
    /* Le fond suit le thème : il était figé en clair (rgba(249,248,246,.85)) et restait
       donc une barre blanche en mode sombre. */
    background: color-mix(in srgb, var(--bg-primary) 85%, transparent);
    backdrop-filter: blur(14px);
    border-bottom: 1px solid var(--border-subtle);
  }
  .logo { display: flex; align-items: center; gap: var(--space-3); text-decoration: none; color: var(--text-primary); }
  .mark {
    font-family: var(--font-heading); font-weight: 900; color: var(--bg-primary);
    background: var(--accent-pk); width: 34px; height: 34px; border-radius: 8px;
    display: grid; place-items: center; font-size: 0.95rem; letter-spacing: -0.04em;
  }
  .word { font-family: var(--font-heading); font-weight: 700; font-size: 1.05rem; letter-spacing: -0.02em; }
  .word em { font-style: normal; color: var(--accent-pk); }
  nav { display: flex; gap: var(--space-1); }
  .goal { position: relative; margin: 0; }
  .goal summary { list-style: none; display: flex; align-items: center; gap: 7px; padding: 10px; font-size: 13px; font-weight: 600; cursor: pointer; color: var(--text-secondary); white-space: nowrap; }
  .goal summary::-webkit-details-marker { display: none; }
  .goal summary.active { color: var(--accent-pk); }
  .goal[open] summary, .goal summary:hover { background: var(--bg-secondary); color: var(--text-primary); }
  .goal-links { position: absolute; top: 100%; left: 0; min-width: 220px; display: flex; flex-direction: column; background: var(--bg-primary); border: 1px solid var(--border-strong); padding: 6px; box-shadow: 0 8px 18px #0001; }
  .goal:last-of-type .goal-links { left: auto; right: 0; }
  .goal-links a { white-space: normal; }
  .tools { display: flex; align-items: center; gap: var(--space-2); margin-left: var(--space-2); }
  nav :global(.language-toggle) { margin-left: 0; }
  nav a {
    text-decoration: none; color: var(--text-secondary);
    padding: var(--space-2) var(--space-3); border-radius: 6px; font-weight: 600;
    font-size: var(--text-sm); transition: background-color 0.2s ease, color 0.2s ease;
  }
  nav a:hover { color: var(--text-primary); background: var(--bg-secondary); }
  nav a.active { color: var(--accent-pk); background: rgba(184, 92, 56, 0.1); }
  .burger { display: none; flex-direction: column; gap: 4px; background: none; border: none; cursor: pointer; padding: 8px; }
  .burger span { width: 22px; height: 2px; background: var(--text-primary); display: block; }
  main { flex: 1; width: 100%; max-width: var(--maxw); margin: 0 auto; padding: var(--space-8) var(--space-6) var(--space-24); }
  footer {
    display: flex; flex-direction: column; gap: 2px; text-align: center;
    padding: var(--space-8) var(--space-6);
    color: var(--text-secondary); font-size: var(--text-sm);
    border-top: 1px solid var(--border-subtle); background: var(--bg-secondary);
  }
  .disclaimer {
    width: 100%;
    background: var(--disclaimer-bg); color: var(--disclaimer-text);
    text-align: center; padding: 6px var(--space-4);
    font-family: var(--font-mono); font-size: var(--text-xs); letter-spacing: 0.02em;
  }
  @media (max-width: 1100px) {
    .burger { display: flex; }
    nav { position: absolute; top: 100%; right: 0; left: 0; flex-direction: column;
      background: var(--bg-primary); border-bottom: 1px solid var(--border-subtle);
      padding: var(--space-3) var(--space-6); display: none; }
    nav.open { display: flex; }
    nav { max-height: calc(100dvh - var(--header-h)); overflow-y: auto; }
    .goal-links, .goal:last-of-type .goal-links { position: static; min-width: 0; box-shadow: none; border: 0; border-left: 2px solid var(--border-strong); margin-left: 18px; }
    .tools { margin: var(--space-2) 0 0; }
    nav :global(.language-toggle) { width: max-content; }
  }
  @media (max-width: 760px) {
    main { padding: var(--space-6) var(--space-4) var(--space-24); }
  }
</style>
