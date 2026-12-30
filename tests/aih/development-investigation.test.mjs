import assert from 'node:assert/strict';
import {developmentCohort,developmentFit,developmentPreview,developmentFinal,developmentInvestigation,DEVELOPMENT_MODELS} from '../../portal/aih/src/development-game.mjs';
let n=0;const ck=(v,msg)=>{assert.ok(v,msg);n++};
const near=(a,b)=>Math.abs(a-b)<1e-12;
for(const rate of [0,.3,.6]){
 const val=developmentCohort('validation',rate),preview=developmentPreview(rate);
 const row=val.find(r=>r.marker===null)??val[0];
 for(const family of DEVELOPMENT_MODELS){
  const exp=developmentInvestigation(rate,family),old=preview.candidates.find(x=>x.family===family);
  ck(JSON.stringify(exp.validation)===JSON.stringify(old.validation),'same validation metrics');
  ck(JSON.stringify(exp.training)===JSON.stringify(old.training),'same training metrics');
  ck(exp.trace.id===row.id&&exp.trace.marker===row.marker,'same validation row');
  ck(exp.trace.impute===old.impute,'train-only imputation');
  ck(exp.trace.terms.length===old.coefficients.length);
  ck(exp.trace.terms.every((v,i)=>v.beta===old.coefficients[i]&&near(v.contribution,v.x*v.beta)));
  const logit=exp.trace.terms.reduce((s,v)=>s+v.contribution,0);
  ck(near(exp.trace.p,1/(1+Math.exp(-logit))));
  ck(exp.trace.terms[0].x===1);
  if(family!=='basic')ck(exp.trace.terms[3].x===(row.marker??old.impute));
  if(family==='indicator')ck(exp.trace.terms[4].x===+(row.marker===null));
  for(const [i,t] of exp.thresholds.entries()){
   ck(t.tp+t.fp+t.tn+t.fn===600);
   ck(t.tp+t.fn===preview.validation.events);
   ck(t.brier===old.validation.brier&&t.auc===old.validation.auc);
   if(i){ck(t.fn>=exp.thresholds[i-1].fn);ck(t.fp<=exp.thresholds[i-1].fp);}
  }
 }
}
assert.throws(()=>developmentInvestigation(.3,'leak'),RangeError);
assert.throws(()=>developmentInvestigation(.7,'basic'),RangeError);
console.log(n+' development trace/threshold checks passed');
class Node{
 constructor(tag,ns=null){this.tagName=tag;this.namespaceURI=ns;this.children=[];this.attrs={};this.style={cssText:''};this.dataset={};this.value='';this.disabled=false;this._text='';this.parent=null;}
 append(...nodes){for(const node of nodes){if(node.parent)node.parent.children=node.parent.children.filter(x=>x!==node);node.parent=this;this.children.push(node);}}
 replaceChildren(...nodes){for(const x of this.children)x.parent=null;this.children=[];this._text='';this.append(...nodes);}
 set textContent(v){this.replaceChildren();this._text=String(v)}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join(' ')}
 set innerHTML(v){this.textContent=v}
 setAttribute(k,v){this.attrs[k]=String(v)}
 get lastElementChild(){return this.children.at(-1)}
 all(){return [this,...this.children.flatMap(x=>x.all())]}
 querySelector(q){return this.all().find(x=>q.startsWith('#')?x.id===q.slice(1):x.tagName===q)??null}
 focus(){globalThis.__dgFocus=this}
 scrollIntoView(){}
}
const store=new Map();
globalThis.document={createElement:t=>new Node(t),createElementNS:(ns,t)=>new Node(t,ns)};
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
const has=(root,s)=>root.textContent.includes(s);
let count=0;
for(const [lang,rate,family] of [['fr',.6,'indicator'],['en',0,'basic']]){
 const {mountDevelopmentGame}=await import('../../portal/aih/src/development-game.mjs?journey='+lang);
 const root=new Node('main');mountDevelopmentGame(root,lang);
 const el=id=>root.querySelector('#dg-'+id);
 const choose=(id,value)=>{const a=el(id);ck(a&&a.children.some(o=>String(o.value)===String(value)),id);a.value=String(value);a.onchange()};
 const click=id=>{const a=el(id);ck(a&&!a.disabled,id);a.onclick()};
 ck(el('next').disabled);ck(!el('fit'));
 choose('rate',rate);choose('missingPrediction','0');click('next');
 ck(el('next').disabled);ck(el('leak').disabled);
 choose('leakPrediction','higher');click('leak');ck(el('next').disabled);
 ck(has(root,lang==='fr'?'Même validation, fuite temporelle artificielle':'Same validation, artificial temporal leakage'));
 click('leak');ck(!el('next').disabled);click('next');
 ck(el('fit').disabled);ck(el('next').disabled);
 ck(!has(root,lang==='fr'?'Vos expériences':'Your experiments'));
 choose('family','mean');choose('modelPrediction','higher');click('fit');ck(el('next').disabled);
 ck(has(root,lang==='fr'?'Contributions au logit':'Contributions to logit'));
 choose('family',family);choose('modelPrediction','lower');click('fit');ck(!el('next').disabled);
 choose('family','median');ck(el('next').disabled);choose('family',family);click('next');
 ck(el('family').children.length===2);ck(el('next').disabled);ck(el('threshold-run').disabled);
 choose('thresholdPrediction','less');click('threshold-run');ck(el('next').disabled);
 choose('threshold',.7);click('threshold-run');ck(!el('next').disabled);
 choose('threshold',.5);ck(el('next').disabled);choose('threshold',.7);ck(!el('next').disabled);
 click('next');ck(!el('family')&&!el('threshold')&&!el('prev')&&!el('next'));
 ck(el('conclusion')&&el('export'));
 ck(el('subgroup-decision')&&!el('subgroup-figure'));
 click('subgroup-global');ck(has(root,lang==='fr'?'une métrique globale':'an overall metric'));
 click('subgroup-gap');ck(has(root,lang==='fr'?'pas à elle seule une preuve':'not proof of unfairness'));
 click('subgroup-denominator');ck(has(root,lang==='fr'?'le dénominateur est le nombre':'the denominator is the number'));
 ck(el('subgroup-figure')&&el('subgroup-denominator').attrs['aria-pressed']==='true');
 ck(el('subgroup-figure').all().some(x=>x.tagName==='line'&&x.attrs['data-dg-group']!==undefined));

 ck(has(root,lang==='fr'?'Rapport final':'Final report'));
 ck(store.get('aih-synthetic-development-test-exposed-v1')==='1');
 if(lang==='en')ck(has(root,'Replay mode'));
 click('reset');ck(has(root,lang==='fr'?'Mode rejeu':'Replay mode'));
 ck(el('next').disabled);ck(globalThis.__dgFocus?.tagName==='h2');
 count++;
}
console.log(count+' FR/EN mock journeys passed, '+n+' total checks');
