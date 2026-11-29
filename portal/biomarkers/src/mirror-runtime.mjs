import {mirrorHeader,mirrorHome,wireMirrorHeader} from '../vendor/explain-core/mirror.mjs';
import {PREFS,resolveLanguage,resolveTheme,languageHref} from '../vendor/explain-core/contract.mjs';
import {config,pageTitles} from './mirror-config.mjs';
import {routeFor} from './mirror-routes.mjs';
const read=k=>{try{return localStorage.getItem(k)}catch{return null}},store=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const root=document.getElementById('bm-header'),main=document.getElementById('main-content'),active=document.body.dataset.mirrorRoute;
let lang=resolveLanguage({search:location.search,stored:read(PREFS.language)}),theme=resolveTheme(read(PREFS.theme)),unwire=()=>{};
function localizeLinks(){
 for(const a of document.querySelectorAll('a[href]')){
  const h=a.getAttribute('href');if(h.startsWith('#')){const id=h.slice(1),path=routeFor(id);if(!document.getElementById(id)&&path!==null&&path!==document.body.dataset.path)a.setAttribute('href',config.base+path+'?lang='+lang+'#'+id)}
  else if(h.startsWith(config.base)){const u=new URL(h,location.origin);u.searchParams.set('lang',lang);a.setAttribute('href',u.pathname+u.search+u.hash)}
  else if(a.hasAttribute('data-link'))a.href=languageHref(h,lang);
 }
}
function renderHeader(){const focus=document.activeElement,wasOpen=root.querySelector('#mirror-nav')?.classList.contains('open'),langFocus=focus?.dataset.mirrorLanguage,actionFocus=focus?.dataset.mirrorAction;
 unwire();root.innerHTML=mirrorHeader({...config,lang,theme,active});unwire=wireMirrorHeader(root,{onLanguage:setLanguage,onTheme:setTheme});
 if(wasOpen){root.querySelector('#mirror-nav').classList.add('open');root.querySelector('[data-mirror-action="menu"]').setAttribute('aria-expanded','true')}
 if(langFocus)root.querySelector(`[data-mirror-language="${langFocus}"]`)?.focus();else if(actionFocus)root.querySelector(`[data-mirror-action="${actionFocus}"]`)?.focus();
}
function translate(){document.documentElement.lang=lang;document.title='Bm Explain — '+document.body.dataset[lang==='fr'?'titleFr':'titleEn'];document.querySelector('meta[name="description"]').content=lang==='fr'?'Cours, simulations, exercices et outils pédagogiques sur les biomarqueurs.':'Courses, simulations, exercises and educational tools about biomarkers.';if(active==='home')main.innerHTML=mirrorHome({...config,lang});
 for(const e of document.querySelectorAll('[data-fr][data-en]'))e.textContent=e.dataset[lang];for(const e of document.querySelectorAll('[data-aria-fr][data-aria-en]'))e.setAttribute('aria-label',lang==='fr'?e.dataset.ariaFr:e.dataset.ariaEn);renderHeader();localizeLinks();}
function setLanguage(next){if(!['fr','en'].includes(next)||next===lang)return;lang=next;store(PREFS.language,lang);try{const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u)}catch{}translate()}
function setTheme(next){theme=resolveTheme(next);document.documentElement.dataset.theme=theme;store(PREFS.theme,theme);renderHeader()}
document.documentElement.dataset.theme=theme;translate();
new MutationObserver(localizeLinks).observe(main,{childList:true,subtree:true});
// Compatibility with pre-mirror links to known sections of the former home page.
if((active==='home'||active==='game')&&location.hash){const id=location.hash.slice(1),path=routeFor(id);if(path!==null&&path!==document.body.dataset.path&&!document.getElementById(id))location.replace(config.base+path+'?lang='+lang+'#'+id)}
