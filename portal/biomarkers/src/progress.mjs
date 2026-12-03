// Local educational state only. Never pass patient data or manual calculator counts.
const local=()=>{try{return globalThis.localStorage??null}catch{return null}};
export const progressKey=id=>'bm-progress-v1:'+id;
export function openProgress(id,answerRules,controlRules={},storage=local()){
 if(!/^[a-z][a-z0-9-]*$/.test(id)||!(answerRules instanceof Map))throw new TypeError('Invalid progress schema');
 const key=progressKey(id),answers=new Map(),controls=Object.create(null);
 const validAnswer=(k,v)=>answerRules.has(k)&&answerRules.get(k)(v);
 const validControl=(k,v)=>Object.hasOwn(controlRules,k)&&controlRules[k].values.includes(v);
 for(const [k,r] of Object.entries(controlRules)){
  if(!Array.isArray(r.values)||!r.values.includes(r.default))throw new TypeError('Invalid control rule');
  controls[k]=r.default;
 }
 try{
  const stored=JSON.parse(storage?.getItem(key)??'null');
  if(stored&&typeof stored==='object'&&stored.version===1){
   if(Array.isArray(stored.answers))for(const entry of stored.answers){if(Array.isArray(entry)&&entry.length===2&&validAnswer(...entry))answers.set(...entry)}
   if(stored.controls&&typeof stored.controls==='object')for(const [k,v] of Object.entries(stored.controls))if(validControl(k,v))controls[k]=v;
  }
 }catch{/* Corrupt or unavailable storage must not block learning. */}
 const save=()=>{
  try{const clean=Object.fromEntries(Object.entries(controls).filter(([k,v])=>validControl(k,v)));storage?.setItem(key,JSON.stringify({version:1,answers:[...answers].filter(([k,v])=>validAnswer(k,v)),controls:clean}));return !!storage}catch{return false}
 };
 const reset=()=>{
  answers.clear();for(const [k,r] of Object.entries(controlRules))controls[k]=r.default;
  try{storage?.removeItem(key)}catch{}
 };
 return {answers,controls,save,reset};
}
export function binaryRules(n){
 if(!Number.isInteger(n)||n<1||n>100)throw new RangeError('Invalid question count');
 return new Map(Array.from({length:n},(_,i)=>[i,v=>typeof v==='boolean']));
}
export const choiceRule=(defaultValue,values)=>({default:defaultValue,values});
// String representation matches native select/range values, no rounding/coercion.
export const rangeChoices=(from,to,step=1)=>Array.from({length:Math.round((to-from)/step)+1},(_,i)=>String(from+i*step));
export function setPressed(root,selector,datasetKey,answer){
 for(const b of root.querySelectorAll(selector))b.setAttribute('aria-pressed',String(answer!==undefined&&b.dataset[datasetKey]===String(answer)));
}

// Decimal answer, French comma or English dot. No coercion of empty or non-decimal strings.
export function parseDecimalAnswer(input){
 if(typeof input!=='string')return NaN;
 const raw=input.trim().replace(',','.');
 return /^[+-]?(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)$/.test(raw)&&Number.isFinite(Number(raw))?Number(raw):NaN;
}
