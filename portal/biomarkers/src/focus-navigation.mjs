// Progressive enhancement: no JavaScript leaves all panels and legacy links available.
export function choosePanel(fragment,available,defaultKey='',targetKey=null){
 const keys=new Set(available);if(targetKey&&keys.has(targetKey))return targetKey;
 if(!fragment)return keys.has(defaultKey)?defaultKey:'';
 if(keys.has(fragment))return fragment;
 if(fragment==='troponin-study'&&keys.has('troponin-guided'))return 'troponin-guided';
 if(fragment==='game'||fragment==='game-index'||fragment==='main-content')return keys.has(defaultKey)?defaultKey:'';
 const prefix=fragment.startsWith('assay-')?'assay-study':fragment.startsWith('fit-')?'fit-study':/^(agr-)/.test(fragment)?'agreement':/^(int-)/.test(fragment)?'interaction':/^(lng-)/.test(fragment)?'longitudinal':/^(sig-)/.test(fragment)?'signature':/^(dca-)/.test(fragment)?'decision':/^(sliders|reset|rare|density|roc|metrics|tp|fp|fn|tn|interpret|threshold|prevalence|separation|sd0|sd1|metric-)/.test(fragment)?(keys.has('synthetic')?'synthetic':'explore'):null;
 if(prefix&&keys.has(prefix))return prefix;
 if(fragment==='synthetic-export'&&keys.has('synthetic'))return 'synthetic';
 return keys.has(defaultKey)?defaultKey:'';
}
export function applyFocus(group,fragment,doc){
 const panels=[...group.querySelectorAll('[data-bm-focus-panel]')],target=fragment?doc.getElementById(fragment):null;
 const targetPanel=target?.closest('[data-bm-focus-panel]'),targetKey=targetPanel&&group.contains(targetPanel)?targetPanel.dataset.bmFocusPanel:null;
 const selected=choosePanel(fragment,panels.map(p=>p.dataset.bmFocusPanel),group.dataset.bmFocusDefault,targetKey);
 for(const p of panels)p.hidden=p.dataset.bmFocusPanel!==selected;
 for(const link of group.querySelectorAll('.bm-focus-nav a[href^="#"]')){
  const id=link.getAttribute('href').slice(1),panel=doc.getElementById(id)?.closest('[data-bm-focus-panel]');
  const key=choosePanel(id,panels.map(p=>p.dataset.bmFocusPanel),group.dataset.bmFocusDefault,panel?.dataset.bmFocusPanel);
  if(key===selected)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
 }
 return {selected,target:target&&!target.closest('[hidden]')?target:null};
}
if(typeof document!=='undefined'&&typeof window!=='undefined'){
 for(const group of document.querySelectorAll('[data-bm-focus-group]')){
  function sync(scroll=false){let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}const result=applyFocus(group,id,document);
   if(scroll&&result.target)requestAnimationFrame(()=>result.target.scrollIntoView({block:'start'}));
  }
  sync();window.addEventListener('hashchange',()=>sync(true));window.addEventListener('load',()=>sync(true),{once:true});
 }
}
