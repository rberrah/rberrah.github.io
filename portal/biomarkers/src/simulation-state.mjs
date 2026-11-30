// Persist only allowlisted fictional simulator parameters and feedback flags for this tab.
const session=()=>{try{return globalThis.sessionStorage??null}catch{return null}};
export function simulationState(id,defaults,bounds,flags={},storage=session()){
 if(!['diagnostic','decision','agreement','interaction','longitudinal','signature'].includes(id))throw new TypeError('Unknown simulation');
 const key='bm-mirror-simulation-v1:'+id;
 const clean=(p,f)=>({p:Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,Number.isFinite(p?.[k])&&p[k]>=bounds[k][0]&&p[k]<=bounds[k][1]&&(!['seed','n'].includes(k)||Number.isInteger(p[k]))?p[k]:v])),flags:Object.fromEntries(Object.entries(flags).map(([k,v])=>[k,(typeof f?.[k]==='boolean'||(v===null&&f?.[k]===null))?f[k]:v]))});
 let initial=clean(null,null);try{const x=JSON.parse(storage?.getItem(key)??'null');if(x?.version===1)initial=clean(x.p,x.flags)}catch{}
 return {...initial,save(p,f){try{storage?.setItem(key,JSON.stringify({version:1,...clean(p,f)}));return !!storage}catch{return false}}};
}
