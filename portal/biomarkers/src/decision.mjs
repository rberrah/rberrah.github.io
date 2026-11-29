import {cdf} from './diagnostic.mjs';
// Analytic expected decision curves in a fictitious population. No fitted model.
export const decisionDefaults=Object.freeze({prevalence:20,base:1,extra:1.5,offset:0,threshold:20});
const logit=p=>Math.log(p/(1-p));
function validate(p){if(![p.prevalence,p.base,p.extra,p.offset,p.threshold].every(Number.isFinite)||p.prevalence<5||p.prevalence>50||p.base<0||p.base>2||p.extra<0||p.extra>2||Math.abs(p.offset)>3||p.threshold<5||p.threshold>60)throw new RangeError('Outside teaching domain');}
function rule(d,pi,t,offset){
  // S|Y=0 ~ N(0,1), S|Y=1 ~ N(d,1); logit predicted risk = logit(pi)+d*S-d²/2+offset.
  const cutoff=d===0?null:(logit(t)-logit(pi)+d*d/2-offset)/d;
  const positive=d===0&&logit(pi)+offset>=logit(t);
  const se=d===0?+positive:cdf(d-cutoff),fpr=d===0?+positive:cdf(-cutoff);
  const tp=pi*se,fp=(1-pi)*fpr;
  return {tp,fp,nb:tp-fp*t/(1-t),auc:cdf(d/Math.SQRT2),se,fpr};
}
export function decision(p){validate(p);const pi=p.prevalence/100,t=p.threshold/100,w=t/(1-t);
  return {baseline:rule(p.base,pi,t,0),added:rule(Math.hypot(p.base,p.extra),pi,t,p.offset),all:{tp:pi,fp:1-pi,nb:pi-(1-pi)*w},none:{tp:0,fp:0,nb:0},weight:w};
}
export function decisionCurve(p){validate(p);return Array.from({length:56},(_,i)=>({threshold:5+i,...decision({...p,threshold:5+i})}));}
export function decisionCSV(p){return ['threshold_pct,prevalence_pct,base_separation,extra_separation,added_logit_offset,nb_baseline,nb_added,nb_all,nb_none',...decisionCurve(p).map(r=>[r.threshold,p.prevalence,p.base,p.extra,p.offset,r.baseline.nb,r.added.nb,r.all.nb,r.none.nb].join(','))].join('\n')+'\n';}
