// Resolve direct links after the synchronous study modules mount their anchors.
export function fragmentId(hash){
 if(typeof hash!=='string'||!hash.startsWith('#')||hash.length<=1)return null;
 try{return decodeURIComponent(hash.slice(1))||null}catch{return null}
}
export function resolveFragment(hash,doc){
 const id=fragmentId(hash);return id?doc.getElementById(id):null;
}
export function restoreFragment(hash,doc){
 const target=resolveFragment(hash,doc);if(!target||target.closest?.('[hidden]'))return false;
 target.scrollIntoView({block:'start',behavior:'instant'});return true;
}
// Do not change hash, history or focus; normal in-page link navigation stays native.
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 const restore=()=>{if(window.location.hash)window.requestAnimationFrame(()=>restoreFragment(window.location.hash,document))};
 if(document.readyState==='complete')restore();else window.addEventListener('load',restore,{once:true});
}
