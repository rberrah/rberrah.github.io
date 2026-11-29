// Synthetic educational model; one row per fictional patient.
export const SEED=20261127;
export function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
export const sigmoid=x=>1/(1+Math.exp(-Math.max(-30,Math.min(30,x))));
export const logit=p=>Math.log(Math.max(1e-12,p)/Math.max(1e-12,1-p));
export function generate(seed=SEED,n=2400,shift=0,offset=0){
 const r=rng(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());
 return Array.from({length:n},(_,i)=>{
 const age=normal(), marker=normal(), group=r()<.45?1:0;
 const p=sigmoid(-1.3+.65*age+1.05*marker+.45*group+shift);
 const y=+(r()<p), future=+(r()<(y?.94:.06));
 return {id:offset+i,age,marker,group,y,future,p};
 });
}
export function split(rows){const a=Math.floor(rows.length*.5),b=Math.floor(rows.length*.75);return {train:rows.slice(0,a),cal:rows.slice(a,b),test:rows.slice(b)};}
export function fit(X,y,steps=700){
 const w=Array(X[0].length).fill(0);
 for(let k=0;k<steps;k++){
 const g=w.map(()=>0);
 for(let i=0;i<X.length;i++){const e=sigmoid(dot(w,X[i]))-y[i];for(let j=0;j<w.length;j++)g[j]+=e*X[i][j];}
 for(let j=0;j<w.length;j++)w[j]-=.15*(g[j]/X.length+(j?0.001*w[j]:0));
 }
 return w;
}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export const features=(r,leak=false)=>[1,r.age,r.marker,r.group,...(leak?[r.future]:[])];
export function auc(y,p){
 let pos=0,neg=0,sum=0;
 const a=p.map((v,i)=>[v,y[i]]).sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<a.length;){let j=i+1;while(j<a.length&&a[j][0]===a[i][0])j++;
 let k=0;for(let h=i;h<j;h++)k+=a[h][1];
 sum+=k*(neg+(j-i-k)/2);pos+=k;neg+=j-i-k;i=j;}
 return pos&&neg?sum/(pos*neg):null;
}
export function metrics(y,p,t=.5){
 const n=y.length;let tp=0,fp=0,tn=0,fn=0,brier=0,mean=0,observed=0;
 for(let i=0;i<n;i++){const pred=p[i]>=t; if(y[i]){if(pred)tp++;else fn++;}else{if(pred)fp++;else tn++;}brier+=(p[i]-y[i])**2;mean+=p[i];observed+=y[i];}
 const ratio=(a,b)=>b?a/b:null;
 return {auc:auc(y,p),brier:brier/n,mean:mean/n,observed:observed/n,tp,fp,tn,fn,sensitivity:ratio(tp,tp+fn),specificity:ratio(tn,tn+fp),ppv:ratio(tp,tp+fp),npv:ratio(tn,tn+fn)};
}
export function bins(y,p,count=10){
 const b=Array.from({length:count},()=>({n:0,p:0,y:0}));
 p.forEach((v,i)=>{const a=b[Math.min(count-1,Math.floor(v*count))];a.n++;a.p+=v;a.y+=y[i];});
 return b.map(a=>a.n?{n:a.n,p:a.p/a.n,y:a.y/a.n}:null).filter(Boolean);
}
export function roc(y,p){
 const pos=y.reduce((a,b)=>a+b,0),neg=y.length-pos;if(!pos||!neg)return [];
 const a=p.map((v,i)=>[v,y[i]]).sort((a,b)=>b[0]-a[0]);let tp=0,fp=0;const out=[[0,0]];
 for(let i=0;i<a.length;){let j=i;while(j<a.length&&a[j][0]===a[i][0]){if(a[j][1])tp++;else fp++;j++;}out.push([fp/neg,tp/pos]);i=j;}return out;
}
export function experiment({seed=SEED,leak=false,scale=1,shift=0,recalibrate=false}={}){
 const {train,cal,test}=split(generate(seed));
 const target=shift===0?test:generate(seed+1,test.length,shift,2400);
 const w=fit(train.map(r=>features(r,leak)),train.map(r=>r.y));
 const score=r=>scale*dot(w,features(r,leak));
 const c=fit(cal.map(r=>[1,score(r)]),cal.map(r=>r.y));
 const raw=target.map(r=>sigmoid(score(r)));
 const p=target.map(r=>sigmoid(recalibrate?dot(c,[1,score(r)]):score(r)));
 const y=target.map(r=>r.y),baseline=train.reduce((s,r)=>s+r.y,0)/train.length;
 return {train,cal,test:target,y,p,raw,baseline,coefficients:w,calibration:c};
}
