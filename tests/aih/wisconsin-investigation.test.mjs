import assert from 'node:assert/strict';
import {wdbcFinal,WDBC_FAMILIES,wdbcPreview,wdbcExplain,wdbcThresholdTradeoff} from '../../portal/aih/src/wdbc-engine.mjs';

// Minimal DOM event harness; not a browser or layout test.
for (const lang of ['en','fr']) {
 let markup='',nodes={},count=0;
 const storage={};
 globalThis.localStorage={getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v};
 const ck=(b,s)=>{assert.ok(b,s);count++};
 const node=a=>({disabled:/\bdisabled\b/.test(a),value:'',focus(){},setAttribute(){},closest(){return {open:false}}});
 const doc={set innerHTML(x){markup=x;nodes=Object.fromEntries([...x.matchAll(/<([a-z0-9]+)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)].map(m=>[m[3],node(m[2])]))},querySelector(s){return s==='h2'?node(''):nodes[s.slice(1)]||null}};
 globalThis.document={createElement:()=>doc};
 const ui=await import('../../portal/aih/src/wisconsin-ui.mjs?investigation='+lang);
 const q=id=>nodes['wd-'+id],state=()=>ui.restoreWisconsin(storage['aih-wisconsin-study-v1']),click=id=>{ck(q(id)&&!q(id).disabled,'blocked '+id);q(id).onclick()},change=(id,v)=>{ck(!!q(id),'missing '+id);q(id).value=v;q(id).onchange()};
 ui.mountWisconsin({append(){}},lang);
 ck(markup.includes(lang==='fr'?'diagnostic masqué':'diagnosis hidden'),'initial measured observations');
 change('casePrediction','A');ck(state().casePrediction==='A','initial forecast persisted');click('next');ck(!q('axis')&&q('next').disabled,'EDA hidden');
 change('edaPrediction','texture');change('axis','2');click('next');ck(!q('leak'),'leak hidden');
 change('leakPrediction','same');click('leak');ck(q('next').disabled&&state().leakActive,'leak blocked');click('leak');click('next');
 ck(!q('probe')&&q('fit').disabled,'model hidden');change('family','tree-5');change('modelPrediction','high');click('fit');ck(q('next').disabled&&!!q('probe'),'one model');
 const prev=wdbcPreview(),tree=prev.models.find(m=>m.family==='tree-5'),fmt=x=>new Intl.NumberFormat(lang,{minimumFractionDigits:3,maximumFractionDigits:3}).format(x);
 ck(state().trialForecasts['tree-5']==='high','first forecast retained');ck(markup.includes(fmt(100*wdbcExplain(tree,prev.train[56]).p)+' %'),'case A prediction exact');ck(markup.includes(fmt(100*wdbcExplain(tree,prev.train[302]).p)+' %'),'case B prediction exact');ck(markup.includes(lang==='fr'?'Votre hypothèse initiale : A':'Your initial hypothesis: A'),'case forecast confronted');
 change('family','three');change('modelPrediction','low');click('fit');ck(state().trialForecasts.three==='low'&&state().trialForecasts['tree-5']==='high','two predictions retained');change('probe','300');click('next');ck(q('next').disabled&&!q('threshold'),'threshold hidden');
 change('thresholdPrediction','less');ck(q('next').disabled&&!markup.includes(lang==='fr'?'Au seuil choisi :':'At selected threshold:'),'threshold consequence hidden');click('threshold-run');ck(q('next').disabled,'one threshold insufficient');change('threshold','0.7');click('threshold-run');
 const trade=wdbcThresholdTradeoff(prev.validation.map(row=>row.y),prev.models.find(m=>m.family==='three').validationPredictions);ck(state().thresholdTrials.length===2,'two thresholds retained without duplicates');ck(markup.includes(lang==='fr'?'Vos seuils essayés':'Your tested thresholds'),'threshold comparison visible');for(const threshold of [.3,.7]){const v=trade.find(x=>x.threshold===threshold);ck(markup.includes(v.fn+' FN · '+v.fp+' FP'),'exact threshold errors');}
 ck(!markup.includes(lang==='fr'?'Test interne indépendant':'Independent internal test'),'test hidden');click('next');let s=state(),direct=wdbcFinal('three',.7);ck(!q('family')&&s.report.m.brier===direct.m.brier&&!s.replay,'logistic locked');
 ck(q('next').disabled&&!q('transferPolicy'),'transfer hidden until forecast');
 const target=ui.transportContrast(direct.m).direction,wrong=target==='same'?'higher':'same';
 change('transferForecast',wrong);ck(state().transferFirst===wrong,'first prediction retained');ck(!!q('transferPolicy')&&q('next').disabled,'wrong forecast requires revision');
 change('transferPolicy','carry');ck(q('next').disabled,'carryover not justified');change('transferPolicy','retune');ck(q('next').disabled,'test retuning invalid');
 change('transferForecast',target);ck(q('next').disabled,'policy still invalid');change('transferPolicy','validate');ck(q('next').disabled&&state().transferFirst===wrong,'calibration interpretation still required');
 const c=ui.calibrationOddsContrast(direct.cal.slope),badCal=c.direction==='smaller'?'larger':'smaller';
 ck(!q('calibration-result'),'contrast results hidden before prediction');change('calibrationForecast',badCal);ck(q('next').disabled&&state().calibrationFirst===badCal,'wrong calibration retains first choice');
 ck(markup.includes(fmt(c.fitted)),'actual measured diagnostic odds ratio displayed');
 ck(markup.includes('id="wd-calibration-figure"')&&markup.includes('data-ratio-bar="original"')&&markup.includes('data-ratio-bar="fitted"'),'responsive ratio comparison uses both computed values');
 change('calibrationForecast',c.direction);ck(!q('next').disabled&&state().calibrationFirst===badCal,'revised calibration allows report');
 click('next');ck(!!q('conclusion'),'report');ck(state().transferPolicy==='validate'&&state().transferForecast===target,'completed transfer persists');ck(state().calibrationForecast===c.direction&&state().calibrationFirst===badCal,'calibration history persists');
 click('reset');ck(state().testSeen&&markup.includes(lang==='fr'?'Mode rejeu':'Replay mode'),'replay warning');
 click('next');change('edaPrediction','concave');change('axis','2');click('next');change('leakPrediction','better');click('leak');click('leak');click('next');
 change('modelPrediction','low');click('fit');change('family','tree-5');change('modelPrediction','low');click('fit');click('next');change('thresholdPrediction','more');click('threshold-run');ck(q('next').disabled,'one threshold insufficient on replay');change('threshold','0.7');click('threshold-run');change('threshold','0.3');click('threshold-run');click('next');
 s=state();direct=wdbcFinal('tree-5',.3);ck(s.replay&&s.report.m.brier===direct.m.brier,'tree replay');
 ck(storage['aih-wisconsin-test-exposed-v1']==='1','independent exposure marker retained');
 delete storage['aih-wisconsin-study-v1'];
 const fresh=await import('../../portal/aih/src/wisconsin-ui.mjs?fresh='+lang);
 fresh.mountWisconsin({append(){}},lang);
 ck(state().step===0&&state().testSeen,'exposure survives missing progress');
 ck(markup.includes(lang==='fr'?'Mode rejeu':'Replay mode'),'fresh progress labelled replay');
 delete storage['aih-wisconsin-test-exposed-v1'];
 storage['aih-wisconsin-study-v1']=ui.serializeWisconsin({step:4,axis:2,viewed:true,leakSeen:true,leakActive:false,family:'three',reason:'brier',threshold:.3,edaPrediction:'texture',leakPrediction:'same',modelPrediction:'low',thresholdPrediction:'more',thresholdTried:true,thresholdTrials:[{family:'three',threshold:.3},{family:'three',threshold:.7}],tried:['radius','three'],testSeen:false});
 const stale=await import('../../portal/aih/src/wisconsin-ui.mjs?stale='+lang);
 stale.mountWisconsin({append(){}},lang);
 ck(!state().testSeen&&!q('next').disabled,'old tab still has pre-test protocol');
 storage['aih-wisconsin-test-exposed-v1']='1';
 click('next');ck(state().replay&&state().testSeen,'lock rechecks exposure from other tab');
 console.log(lang+': '+count+' mock journey checks passed');
}
delete globalThis.document;delete globalThis.localStorage;
const ui=await import('../../portal/aih/src/wisconsin-ui.mjs?investigation=numeric');
let n=0;const ck=x=>{assert.ok(x);n++};
const base={step:4,axis:2,viewed:true,leakSeen:true,leakActive:false,family:'three',reason:'brier',threshold:.3,edaPrediction:'texture',leakPrediction:'same',modelPrediction:'low',thresholdPrediction:'more',thresholdTried:true,tried:['radius','three'],testSeen:false};
for(const family of WDBC_FAMILIES)for(const threshold of [.1,.3,.5,.7]){
 const direct=wdbcFinal(family,threshold),c=ui.calibrationOddsContrast(direct.cal.slope),d=ui.transportContrast(direct.m).direction;
 const raw={...base,step:6,family,threshold,tried:['radius',family],testSeen:true,replay:true,conclusion:'secret',transferFirst:d,transferForecast:d,transferPolicy:'validate',calibrationFirst:c.direction,calibrationForecast:c.direction};
 const v=ui.restoreWisconsin(ui.serializeWisconsin(raw));
 ck(ui.restoreWisconsin(ui.serializeWisconsin({...raw,calibrationFirst:undefined,calibrationForecast:undefined})).step===5);
 ck(v.calibrationForecast===c.direction);ck(Math.abs(c.fitted-Math.exp(Math.log(2)*direct.cal.slope))<1e-10);
 ck(v.step===6);ck(v.report.m.brier===direct.m.brier);ck(v.report.m.auc===direct.m.auc);ck(v.report.m.fn===direct.m.fn);ck(v.report.m.fp===direct.m.fp);ck(v.report.y.length===115);ck(v.replay&&v.testSeen);ck(!ui.serializeWisconsin(raw).includes('secret'));
}
ck(ui.restoreWisconsin(ui.serializeWisconsin(base)).step===4);ck(ui.restoreWisconsin(ui.serializeWisconsin({...base,tried:['three']})).step===3);ck(ui.restoreWisconsin(ui.serializeWisconsin({...base,leakActive:true})).step===0);ck(ui.restoreWisconsin(ui.serializeWisconsin({...base,family:'leak'})).step===0);ck(ui.restoreWisconsin(ui.serializeWisconsin({...base,step:0,testSeen:true})).testSeen);
const p=wdbcPreview(),a=p.train[56],b=p.train[302];
ck(a.id===208&&b.id===105);ck(a.y===0&&b.y===1);ck(a.x[0]===b.x[0]);ck(a.x[1]>b.x[1]&&a.x[2]<b.x[2]);
const model=f=>p.models.find(x=>x.family===f),risk=(f,r)=>wdbcExplain(model(f),r).p;
ck(risk('radius',a)===risk('radius',b));ck(risk('radius-texture',a)>risk('radius-texture',b));ck(risk('three',a)<risk('three',b));
const bad=ui.restoreWisconsin(ui.serializeWisconsin({...base,edaPrediction:'high',casePrediction:'B',trialForecasts:{three:'low','tree-5':'texture',leak:'high'},thresholdTrials:[{family:'three',threshold:.3},{family:'three',threshold:.3},{family:'leak',threshold:.3},{family:'three',threshold:.7}]}));
ck(bad.edaPrediction==='');ck(bad.casePrediction==='B');ck(JSON.stringify(bad.trialForecasts)==='{"three":"low"}');ck(bad.thresholdTrials.length===2);ck(bad.thresholdTrials[1].threshold===.7);
console.log(n+' numeric and resume checks passed');

const gate={family:'three',threshold:.3,thresholdPrediction:'more',thresholdTried:true};
for(const trials of [[],[{family:'three',threshold:.3}],[{family:'three',threshold:.3},{family:'radius',threshold:.7}],[{family:'three',threshold:.3},{family:'three',threshold:.3}],[{family:'three',threshold:.1},{family:'three',threshold:.7}]])ck(!ui.thresholdComparisonReady({...gate,thresholdTrials:trials}));
ck(ui.thresholdComparisonReady({...gate,thresholdTrials:[{family:'three',threshold:.3},{family:'three',threshold:.7}]}));
ck(!ui.thresholdComparisonReady({...gate,thresholdTried:false,thresholdTrials:[{family:'three',threshold:.3},{family:'three',threshold:.7}]}));

const near=(x,y)=>Math.abs(x-y)<1e-10;
const projection=ui.expectedTransfer(.9,.8,.1);
ck(near(projection.tp,90));ck(near(projection.fn,10));ck(near(projection.fp,180));ck(near(projection.tn,720));ck(near(projection.ppv,1/3));
const contrast=ui.transportContrast({sensitivity:.9,specificity:.8});
ck(contrast.direction==='lower');ck(near(contrast.high.ppv,.75));
ck(ui.transportContrast({sensitivity:.9,specificity:1}).direction==='same');
ck(ui.transportContrast({sensitivity:0,specificity:.9}).direction==='same');
ck(ui.transportContrast({sensitivity:0,specificity:1}).direction==='undefined');
assert.throws(()=>ui.expectedTransfer(-.1,.8,.1),RangeError);assert.throws(()=>ui.expectedTransfer(.9,.8,.1,0),RangeError);
for(const family of WDBC_FAMILIES)for(const threshold of [.1,.3,.5,.7]){
 const r=wdbcFinal(family,threshold),c=ui.transportContrast(r.m);
 for(const p of [c.low,c.high]){
  ck(near(p.tp+p.fn+p.fp+p.tn,1000));ck(near(p.tp+p.fn,1000*p.prevalence));
  ck(p.ppv===null||p.ppv>=0&&p.ppv<=1);
 }
 ck(['lower','same','undefined'].includes(c.direction));
}
for(const [slope,expected,ratio] of [[.5,'smaller',Math.sqrt(2)],[1,'equal',2],[2,'larger',4],[-1,'smaller',.5],[null,'unavailable',null],[NaN,'unavailable',null]]){
 const c=ui.calibrationOddsContrast(slope);ck(c.direction===expected);ck(ratio===null?c.fitted===null:near(c.fitted,ratio));
}
console.log(n+' cumulative numeric, calibration and transfer checks passed');
