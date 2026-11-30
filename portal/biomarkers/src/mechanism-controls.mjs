// Shared controls for the three reference biomarker teaching labs.
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function presetMatch(p,presets){
 return Object.keys(presets).find(k=>Object.entries(presets[k]).every(([f,v])=>Number(p[f])===v))??null;
}
export function presetButtons(prefix,names,p,presets,l){
 const selected=presetMatch(p,presets);
 return '<div class="bm-lab-presets"><p class="bm-lab-label">'+l('Scénarios de départ','Starting scenarios')+'</p><div class="bm-case-actions">'+names.map(([key,fr,en])=>'<button type="button" data-'+prefix+'-preset="'+esc(key)+'" aria-pressed="'+(key===selected)+'">'+esc(l(fr,en))+'</button>').join('')+'</div><p class="bm-lab-status" data-'+prefix+'-scenario>'+esc(selected?l(...names.find(x=>x[0]===selected).slice(1)):l('Réglages personnalisés','Custom settings'))+'</p></div>';
}
export function syncPreset(root,prefix,names,p,presets,l){
 const selected=presetMatch(p,presets);
 for(const b of root.querySelectorAll('[data-'+prefix+'-preset]'))b.setAttribute('aria-pressed',String(b.getAttribute('data-'+prefix+'-preset')===selected));
 const status=root.querySelector('[data-'+prefix+'-scenario]');if(status)status.textContent=selected?l(...names.find(x=>x[0]===selected).slice(1)):l('Réglages personnalisés','Custom settings');
}
export function groupedControls(prefix,groups,fields,p,l){
 const keys=groups.flatMap(g=>g[2]);if(keys.length!==fields.length||new Set(keys).size!==keys.length||keys.some(k=>!fields.some(f=>f[0]===k)))throw Error('Invalid teaching control grouping');
 return '<div class="bm-lab-controls">'+groups.map(([fr,en,ks])=>'<fieldset><legend>'+esc(l(fr,en))+'</legend><div class="bm-lab-fields">'+ks.map(k=>{const [key,f,e,lo,hi,step]=fields.find(x=>x[0]===k);return '<label class="bm-case-field"><span>'+esc(l(f,e))+'</span><output data-'+prefix+'-value="'+esc(key)+'"></output><input type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+esc(p[key])+'" data-'+prefix+'-field="'+esc(key)+'"></label>'}).join('')+'</div></fieldset>').join('')+'</div>';
}

export function mobileReadout(prefix,l){
 return '<div class="bm-lab-mobile-readout"><span data-'+prefix+'-summary></span><button type="button" data-'+prefix+'-jump>'+esc(l('Graphique','Chart'))+'</button></div>';
}
export function updateReadout(root,prefix,text){
 const node=root.querySelector('[data-'+prefix+'-summary]');if(node)node.textContent=text;
}
export function jumpToOutput(root,prefix,button,selector){
 if(!button?.hasAttribute('data-'+prefix+'-jump'))return false;
 const target=root.querySelector(selector);target?.focus({preventScroll:true});target?.scrollIntoView({block:'start'});return true;
}
