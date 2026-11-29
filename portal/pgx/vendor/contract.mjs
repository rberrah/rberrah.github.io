// Explain-Core v0: pure shared contract; no framework, storage, network or clinical computation.
export const SPACES = Object.freeze(["game","learn","practice","tools","explore"]);
export const LABELS = Object.freeze({game:{fr:"Game",en:"Game"},learn:{fr:"Cours",en:"Learn"},practice:{fr:"Exercices",en:"Practice"},tools:{fr:"Outils",en:"Tools"},explore:{fr:"Illustrations",en:"Explore"}});
export const PREFS = Object.freeze({language:"pharmacometrie-language",theme:"pk-theme"});
export function resolveLanguage({search="",stored=null,legacy=null}={}){
 const q=new URLSearchParams(search).get("lang");
 return [q,stored,legacy].find(x=>x==="fr"||x==="en")||"fr";
}
export function resolveTheme(value){return ["system","light","dark"].includes(value)?value:"system";}
export function languageHref(href,lang,{origin="https://rberrah.github.io",explicit=true}={}){
 if(!["fr","en"].includes(lang))throw new TypeError("Unsupported language");
 const base=new URL(origin),url=new URL(href,base);
 if(url.origin!==base.origin||!["http:","https:"].includes(url.protocol))return href;
 if(explicit||lang==="en")url.searchParams.set("lang",lang);
 else url.searchParams.delete("lang");
 return /^[a-z][a-z0-9+.-]*:/i.test(href)?url.href:url.pathname+url.search+url.hash;
}
export function validateManifest(manifest){
 const errors=[];
 const bilingual=x=>x&&["fr","en"].every(l=>typeof x[l]==="string"&&x[l].trim().length>0);
 if(!manifest||typeof manifest!=="object")return ["Missing manifest"];
 if(!bilingual(manifest.title))errors.push("Missing bilingual title");
 if(!Array.isArray(manifest.spaces))return [...errors,"Missing spaces"];
 for(const id of SPACES){
  const entries=manifest.spaces.filter(x=>x?.id===id);
  if(entries.length!==1){errors.push("Exactly one space required: "+id);continue;}
  const entry=entries[0];
  if(!bilingual(entry.description))errors.push("Missing bilingual description: "+id);
  if(!["available","planned","in-development"].includes(entry.status))errors.push("Invalid status: "+id);
  if(entry.status==="available"&&!(typeof entry.route==="string"&&/^\/(?!\/)/.test(entry.route)))errors.push("Available space requires an internal route: "+id);
  if(entry.status!=="available"&&entry.route!=null)errors.push("Unreleased space must not advertise a live route: "+id);
 }
 if(manifest.spaces.some(x=>!SPACES.includes(x?.id)))errors.push("Unknown space");
 return errors;
}
export function validateEvidence(record){
 const errors=[];
 if(!record||typeof record!=="object")return ["Missing evidence metadata"];
 if(!["synthetic","public-measured","public-aggregate","conceptual"].includes(record.kind))errors.push("Invalid evidence kind");
 if(!record.scope||typeof record.scope!=="string")errors.push("Missing evidence scope");
 if(!record.limitations||!["fr","en"].every(l=>typeof record.limitations[l]==="string"&&record.limitations[l].trim()))errors.push("Missing bilingual limitations");
 if(["public-measured","public-aggregate"].includes(record.kind)&&(!Array.isArray(record.sources)||!record.sources.length||record.sources.some(s=>!s?.url||!/^https:\/\//.test(s.url)||!s.version)))errors.push("Public evidence requires source URL and version");
 if(record.kind==="synthetic"&&(!Number.isInteger(record.seed)||!record.generator))errors.push("Synthetic evidence requires generator and integer seed");
 return errors;
}
