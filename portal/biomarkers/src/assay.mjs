// He et al., J Clin Lab Anal 2022, DOI 10.1002/jcla.24206, tables 1, 2, 5.
export const qc=[
 {id:'PC1',n:15,matched:[90.4,.95,1.20],open:[112.07,.76,1.19]},
 {id:'PC2',n:15,matched:[357.87,.76,1.00],open:[404.87,.40,.62]},
 {id:'B2',n:15,matched:[174.8,.57,1.15],open:[177.2,.80,.87]},
 {id:'B3',n:15,matched:[816.47,.56,1.16],open:[825.2,.31,.29]}
];

/** Absolute total SD derived from the published mean and total CV, not raw replicates. */
export function precisionScale(row,method){
 if(!['matched','open'].includes(method)||!row||!Array.isArray(row[method])||row[method].length!==3)throw new RangeError('Precision method or row');
 const [mean,,cv]=row[method];
 if(!Number.isFinite(mean)||mean<=0||!Number.isFinite(cv)||cv<0)throw new RangeError('Precision aggregate');
 return {mean,cv,sd:mean*cv/100};
}
export function precisionComparisonRows(){
 return ['matched','open'].flatMap(method=>[qc[0],qc[3]].map(row=>({id:row.id,method,...precisionScale(row,method)})));
}
export function precisionTransferReport(state={}){
 const choice=(value,allowed)=>allowed.includes(value)?value:'pending';
 const first=choice(state.precisionFirst,['same','different']),final=choice(state.precisionPrediction,['same','different']);
 const transferFirst=choice(state.precisionTransferFirst,['lower','same','higher']),transferFinal=choice(state.precisionTransfer,['lower','same','higher']);
 return {first,final,transferFirst,transferFinal,complete:final==='different'&&transferFinal==='higher',data:precisionComparisonRows(),source:'He et al. Table 1; mean × total CV / 100',scope:'aggregate analytical precision; not bias, uncertainty interval, biological variation or decision threshold'};
}
export function precisionResumeStage(state){
 return +state.stage>2&&!precisionTransferReport(state).complete?'2':state.stage;
}
export function precisionNavigationAllowed(state,next){
 return !(+state.stage===2&&next===3&&!precisionTransferReport(state).complete);
}

export const eqa=[[125,125,124],[407,407.3,409],[330,330,330.3],[604,603.7,609],[235,234.7,236.3]];
export const dilution=[[1,8185.7,8185.7,8755,8755],[2,4092.8,4332.7,4377.5,4368],[4,2046.4,2119.3,2188.8,2090.3],[8,1023.2,1138.3,1094.4,1107],[10,818.6,892.5,875.5,871]];
export const reported={comparison:{n:34,slope:.984,intercept:-.541,slopeCI:[.977,.996],interceptCI:[-1.967,.580],bias:-1.842,loa:[-5.178,1.494]},lower:[2.06,2.46],dobutamine:{dose:8,matchedLow:-20.6,matchedMedium:-15}};
export function bias(target,value){
 if(!Number.isFinite(target)||target<=0||!Number.isFinite(value)||value<0)throw new RangeError('Invalid concentration');
 return 100*(value-target)/target;
}
export function accepts(b,limit){
 if(!Number.isFinite(b)||!Number.isFinite(limit)||limit<0)throw new RangeError('Invalid bias limit');
 return Math.abs(b)<=limit+1e-12;
}
export function evaluate(limit=6){
 if(!Number.isFinite(limit)||limit<0||limit>100)throw new RangeError('Invalid tolerance');
 const row=(id,matched,open)=>({id,matched,open,passMatched:accepts(matched,limit),passOpen:accepts(open,limit)});
 return {eqa:eqa.map(([t,m,o])=>row(t,bias(t,m),bias(t,o))),dilution:dilution.map(([d,tm,m,to,o])=>row(d,bias(tm,m),bias(to,o)))};
}
// Largest contiguous tested dilution meeting tolerance, not extrapolated to intermediate/untested factors.
export function largestTested(rows,method){
 if(!['matched','open'].includes(method))throw new RangeError('Invalid method');
 let result=null;for(const r of rows){if(!r[method==='matched'?'passMatched':'passOpen'])break;result=r.id}return result;
}

// Fixed published measurements; operational requirements are explicitly fictional.
export const caseDefaults=Object.freeze({cv:'3.2',bias:'6',factor:'4',context:'routine',method:'both',design:'complete'});
export const caseOptions=Object.freeze({cv:['1','2','3.2'],bias:['3','6','9'],factor:['1','2','4','8','10'],context:['routine','interference'],method:['both','matched','open'],design:['complete','correlation']});
export function assessCase(options={}){
 const p={...caseDefaults,...options};for(const [k,v] of Object.entries(caseOptions))if(!v.includes(p[k]))throw new RangeError('Invalid case option '+k);
 const d=evaluate(+p.bias), methods=['matched','open'].map(method=>{const cvs=qc.map(r=>({id:r.id,mean:r[method][0],within:r[method][1],total:r[method][2],pass:r[method][2]<+p.cv}));const key=method==='matched'?'passMatched':'passOpen',eqaPassed=d.eqa.filter(r=>r[key]).length,max=largestTested(d.dilution,method);const fit=cvs.every(r=>r.pass)&&eqaPassed===d.eqa.length&&max!==null&&max>=+p.factor;return {method,cvs,eqaPassed,max,fit,scope:p.context==='interference'?(method==='matched'?'interference-observed':'interference-check-needed'):'local-validation-needed'};});
 const selected=methods.filter(m=>p.method==='both'||m.method===p.method),eligible=selected.filter(m=>m.fit&&p.design==='complete').map(m=>m.method);
 return {p,methods,eqa:d.eqa,dilution:d.dilution,designOK:p.design==='complete',selected,eligible,scopeEligible:eligible.filter(m=>p.context!=='interference'||m!=='matched')};
}

/** Reproducible teaching assessment; no individual samples or clinical authorization. */
export function assayReport(state,mode='guided'){
 const a=assessCase(state),conclusion=state.conclusion??'pending',plan=state.plan??'pending';
 const outcome=conclusion==='conditional'&&a.scopeEligible.length>0||conclusion==='reject'&&a.scopeEligible.length===0||conclusion==='defer';
 const complete=(mode==='independent'||(state.mechanism==='signal'&&a.designOK&&['correct','worked'].includes(state.calculation)&&precisionTransferReport(state).complete))&&outcome&&plan==='paired';
 return {version:'bm-assay-assessment-1',source:{doi:'10.1002/jcla.24206',license:'CC-BY-4.0',tables:[1,2,5],figures:[2,3]},mode,status:complete?'reasoned-teaching-assessment':'draft',criteria:Object.fromEntries(Object.keys(caseDefaults).map(k=>[k,a.p[k]])),learning:{mechanism:state.mechanism??'pending',calculation:state.calculation??'pending',conclusion,plan,...(mode==='guided'?{precision:precisionTransferReport(state)}:{})},results:{methods:a.selected,eqa:a.eqa,dilution:a.dilution,numericalCandidates:a.eligible,contextualCandidates:a.scopeEligible,publishedComparison:reported.comparison,publishedInterference:reported.dobutamine},publishedAggregates:{qc,eqa,dilution},sensitivity:[3,6,9].flatMap(b=>[2,4,8].map(f=>{const z=assessCase({...a.p,bias:String(b),factor:String(f)});return {bias:b,requiredFactor:f,numerical:z.eligible,contextual:z.scopeEligible}})),limits:['Local aggregate evidence, no individual results or refitted inference','Teaching criteria are not universal acceptance limits','Largest contiguous tested dilution, not proof of linearity','Interference findings are context- and method-specific','No clinical validation or authorization'],nextStudy:plan==='paired'?['Prespecify acceptance by intended use','Independent paired samples across reportable range','Repeated controls, assigned targets and matrix-specific interference tests','Transition and longitudinal comparability assessment']:[],note:'Educational dossier; no clinical recommendation.'};
}
