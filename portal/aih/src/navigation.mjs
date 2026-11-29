import {ecosystemLinks} from './ecosystem.mjs';

// The shared ordered registry is the single source of ecosystem destinations.
export function ecosystemMenu(lang){
 const fr=lang==='fr',label=fr?'Écosystème':'Ecosystem';
 return '<details id="ecosystem-menu"><summary>'+label+'</summary><ul>'+ecosystemLinks(lang).map(e=>'<li><a data-ecosystem="'+e.key+'" href="'+e.url+'">'+e.label+'</a></li>').join('')+'</ul></details>';
}
export function portalLink(lang){return '<a class="portal-link" href="https://rberrah.github.io/">'+(lang==='fr'?'Site principal':'Main site')+'</a>';}
export function explicitLanguageUrl(href,lang){
 if(!['fr','en'].includes(lang))throw new RangeError('Unsupported language');
 const url=new URL(href);url.searchParams.set('lang',lang);return url.href;
}

// Native disclosure groups: same independent destinations, no mandatory sequence.
export function objectiveMenu(lang,page){
 const fr=lang==='fr',t=(a,b)=>fr?a:b;
 const link=(id,label)=>'<li><a href="#'+id+'" '+(page===id||['game-interpret','game-comparison','game-development'].includes(page)&&id==='game'?'aria-current="page"':'')+'>'+label+'</a></li>';
 const group=(id,label,items)=>'<details id="'+id+'"><summary>'+label+'</summary><ul>'+items.join('')+'</ul></details>';
 return group('learn-menu',t('Apprendre','Learn'),[link('game','Game'),link('learn',t('Cours','Learn')),link('practice',t('Exercices','Practice'))])+group('explore-menu',t('Explorer','Explore'),[link('explore',t('Illustrations','Explore'))])+group('tools-menu',t('Outils','Tools'),[link('tools',t('Évaluateurs et simulations','Evaluators and simulations'))]);
}
export function resourceMenu(lang){
 return '<details id="resources-menu"><summary>'+(lang==='fr'?'Ressources':'Resources')+'</summary><ul><li><a href="#resources">'+(lang==='fr'?'Références et limites':'References and limitations')+'</a></li><li>'+portalLink(lang)+'</li></ul></details>';
}
export function wireNavigation(header){
 const panel=header.querySelector('#navigation-panel'),button=header.querySelector('#nav-toggle');
 const close=(returnFocus=false)=>{
  const active=header.querySelector('details[open] summary');
  if(returnFocus){if(button.getClientRects().length&&button.getAttribute('aria-expanded')==='true')button.focus();else active?.focus();}
  header.querySelectorAll('details[open]').forEach(d=>d.open=false);button.setAttribute('aria-expanded','false');
 };
 button.addEventListener('click',()=>{if(button.getAttribute('aria-expanded')==='true')close();else button.setAttribute('aria-expanded','true');});
 header.addEventListener('click',e=>{const summary=e.target.closest('summary');if(summary)header.querySelectorAll('details[open]').forEach(d=>{if(d!==summary.parentElement)d.open=false;});if(e.target.closest('#navigation-panel a'))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(button.getAttribute('aria-expanded')==='true'||header.querySelector('details[open]'))){e.preventDefault();close(true);}});
 document.addEventListener('click',e=>{if(!header.contains(e.target))close();});
 return {close,panel};
}
