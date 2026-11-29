// Independent paired samples, original educational/research method-comparison implementation.
// Bland–Altman 1999, doi:10.1177/096228029900800204.
// No fitting of repeatability or patient-level conclusions. Input contains only two positive numeric columns.
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export const version='bm-creatinine-agreement-1';
export function parsePairs(csv,unit='umol'){
 if(typeof csv!=='string'||csv.length>250000||!['umol','mgdl'].includes(unit))throw Error('format');
 const lines=csv.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(lines.length<4||lines.length>2001||lines[0].trim().toLowerCase()!=='method_a,method_b')throw Error('header');
 const factor=unit==='mgdl'?88.4:1;
 return lines.slice(1).map((row,i)=>{
  const cells=row.split(',').map(s=>s.trim());
  if(cells.length!==2||cells.some(s=>!/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)))throw Error('row '+(i+2));
  const pair=cells.map(v=>Number(v)*factor);
  if(pair.some(v=>!Number.isFinite(v)||v<=0||v>20000))throw Error('range '+(i+2));
  return pair;
 });
}
// This deterministic example illustrates a proportional difference and concentration-dependent dispersion.
export const demoCSV='method_a,method_b\n'+Array.from({length:24},(_,i)=>{const a=35+i*14,b=a*(1.025+.055*Math.sin(i*2.7)) + 2;return a.toFixed(2)+','+b.toFixed(2)}).join('\n')+'\n';
export function pairedAssessment(pairs,{scale='absolute',biasLimit=5,individualLimit=15}={}){
 if(!['absolute','ratio'].includes(scale)||!Array.isArray(pairs)||pairs.length<3||pairs.length>2000||pairs.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isFinite(x)||x<=0||x>20000)))throw Error('pairs');
 if(!Number.isFinite(biasLimit)||!Number.isFinite(individualLimit)||biasLimit<=0||individualLimit<=0||biasLimit>individualLimit||biasLimit>99||individualLimit>99|| (scale==='ratio'&&individualLimit>=100))throw Error('criteria');
 const n=pairs.length, transformed=pairs.map(([a,b])=>scale==='ratio'?[Math.log(a),Math.log(b)]:[a,b]);
 const d=transformed.map(([a,b])=>b-a),m=transformed.map(([a,b])=>(a+b)/2),bias=mean(d),sd=Math.sqrt(d.reduce((s,v)=>s+(v-bias)**2,0)/(n-1)),low=bias-1.96*sd,high=bias+1.96*sd;
 const map=scale==='ratio'?Math.exp:x=>x;
 const bounds=scale==='ratio'?[1-individualLimit/100,1+individualLimit/100]:[-individualLimit,individualLimit],biasBounds=scale==='ratio'?[1-biasLimit/100,1+biasLimit/100]:[-biasLimit,biasLimit];
 const values={bias:map(bias),lower:map(low),upper:map(high)};
 const xm=mean(m),den=m.reduce((s,v)=>s+(v-xm)**2,0),slope=den>0?m.reduce((s,v,i)=>s+(v-xm)*(d[i]-bias),0)/den:null;
 const points=m.map((v,i)=>[map(v),map(d[i])]);
 const within=points.filter(([,v])=>v>=bounds[0]&&v<=bounds[1]).length;
 return {version,n,scale,biasLimit,individualLimit,values,bounds,biasBounds,sd,points,slope,within,biasPass:values.bias>=biasBounds[0]&&values.bias<=biasBounds[1],loaPass:values.lower>=bounds[0]&&values.upper<=bounds[1],assumptions:'independent pairs; approximate normal differences on analysis scale; stable dispersion; no estimated limits uncertainty; descriptive teaching comparison'};
}
export function report(pairs,settings,source){const a=pairedAssessment(pairs,settings);return {version,source,inputUnit:'µmol/L',methodDifference:'B minus A or B/A on log scale',parameters:settings,pairs,results:{n:a.n,values:a.values,bounds:a.bounds,biasBounds:a.biasBounds,sd:a.sd,slope:a.slope,within:a.within,biasPass:a.biasPass,loaPass:a.loaPass},assumptions:a.assumptions}}
