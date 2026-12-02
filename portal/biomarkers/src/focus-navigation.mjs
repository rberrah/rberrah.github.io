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
 const visibleTarget=target&&!target.closest('[hidden]')?target:null;
 const fallback=fragment&&selected?panels.find(p=>p.dataset.bmFocusPanel===selected&&!p.hidden):null;
 return {selected,target:visibleTarget??fallback??null};
}
// Only deliberate in-page activations move keyboard focus. Initial load and Back/Forward
// restore visibility and scroll without stealing focus. Never focus a hidden panel.
export function focusDestination(target){
 if(!target||target.closest('[hidden]'))return false;
 const node=target.matches('a,button,input,select,textarea,[tabindex]')?target:
  target.matches('h1,h2,h3,h4')?target:target.querySelector('h2,h3,h4')??target;
 if(!node.hasAttribute('tabindex')&&!node.matches('a,button,input,select,textarea'))node.setAttribute('tabindex','-1');
 node.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});return true;
}
if(typeof document!=='undefined'&&typeof window!=='undefined'){
 for(const group of document.querySelectorAll('[data-bm-focus-group]')){
  let requested=null;
  function sync(scroll=false,focus=false){
   let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}
   const result=applyFocus(group,id,document);
   if(scroll&&result.target)requestAnimationFrame(()=>{
    if(result.target.closest('[hidden]'))return;
    if(focus)focusDestination(result.target);
    else result.target.scrollIntoView({block:'start',behavior:'instant'});
   });
  }
  group.addEventListener('click',event=>{
   const a=event.target.closest?.('a[href^="#"]');
   if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||a.hasAttribute('download')||a.target&&a.target!=='_self')return;
   const href=a.getAttribute('href');let id;try{id=decodeURIComponent(href.slice(1))}catch{return}
   if(!id)return;
   const target=document.getElementById(id);
   if(!target||!group.contains(target))return;
   // Same fragment does not emit hashchange. Native activation still needs to focus the target.
   if(location.hash===href){event.preventDefault();requested=null;sync(true,true)}
   else requested=id;
  });
  sync();
  window.addEventListener('hashchange',()=>{let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}const focus=requested!==null&&requested===id;requested=null;sync(true,focus)});
  window.addEventListener('load',()=>sync(true),{once:true});
 }
}
