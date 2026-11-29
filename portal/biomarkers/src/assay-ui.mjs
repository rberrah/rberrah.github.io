import {openProgress,binaryRules,choiceRule,rangeChoices,setPressed} from './progress.mjs';
import {qc,evaluate,largestTested} from './assay.mjs';
const $=id=>document.getElementById('assay-'+id),root=$('study'),lang=()=>document.documentElement.lang==='en'?'en':'fr',tr=(f,e)=>lang()==='fr'?f:e,fmt=(n,d=2)=>n.toLocaleString(lang(),{minimumFractionDigits:d,maximumFractionDigits:d});
const progress=openProgress('assay',binaryRules(5),{qc:choiceRule('PC1',['PC1','PC2','B2','B3']),limit:choiceRule('6',rangeChoices(0,15,.5))});
const answers=progress.answers;
const controls=["qc","limit"];
function restore(){for(const k of controls)$(k).value=progress.controls[k]}
function persist(){for(const k of controls)progress.controls[k]=$(k).value;progress.save()}
restore();
function render(){
 const limit=+$('limit').value,d=evaluate(limit),v=qc.find(x=>x.id===$('qc').value);
 $('limit-value').textContent=fmt(limit,1)+' %';
 $('qc-table').innerHTML=['matched','open'].map((m,i)=>'<tr><th scope="row">'+(i?tr('Ouvert','Open'):tr('Assorti','Matched'))+'</th>'+[...v[m],v[m][0]*v[m][2]/100].map(n=>'<td>'+fmt(n)+'</td>').join('')+'</tr>').join('');
 const cells=(r)=>'<tr><th scope="row">'+r.id+'</th>'+[['matched','passMatched'],['open','passOpen']].map(([m,k])=>'<td>'+fmt(r[m])+' % — '+(r[k]?tr('Acceptable','Acceptable'):tr('Hors limite','Outside limit'))+'</td>').join('')+'</tr>';
 for(const k of ['eqa','dilution'])$(k).innerHTML=d[k].map(cells).join('');
 $('max').textContent=tr('Plus grand facteur testé contigu acceptable : assorti ','Largest contiguous acceptable tested factor: matched ')+(largestTested(d.dilution,'matched')??'—')+tr(' ; ouvert ','; open ')+(largestTested(d.dilution,'open')??'—');
 const span=Math.max(15,limit),x=i=>57+i*85,y=v=>122-v/span*90;
 let svg='<rect x="45" y="'+y(limit)+'" width="374" height="'+(y(-limit)-y(limit))+'" fill="var(--a)" opacity=".10"/><path d="M45 32V212H419 M45 122H419" fill="none" stroke="currentColor"/>';
 for(const v of [-span,-span/2,0,span/2,span])svg+='<text x="38" y="'+(y(v)+4)+'" text-anchor="end">'+fmt(v,0)+'%</text>';
 d.dilution.forEach((r,i)=>{svg+='<text x="'+x(i)+'" y="232" text-anchor="middle">'+r.id+'</text><circle cx="'+(x(i)-4)+'" cy="'+y(r.matched)+'" r="5" fill="var(--a)"/><rect x="'+(x(i)+1)+'" y="'+(y(r.open)-4)+'" width="8" height="8" fill="var(--b)"/>'});
 svg+='<text x="235" y="253" text-anchor="middle">'+tr('Facteur de dilution','Dilution factor')+'</text>';
 $('plot').innerHTML=svg;$('plot').setAttribute('aria-label',tr('Biais de dilution mesurés pour les deux systèmes et tolérance','Measured dilution biases for both systems and tolerance'));
 $('progress').textContent=tr('Étapes validées : ','Steps completed: ')+[...answers.values()].filter(Boolean).length+'/5';
 root.querySelectorAll('[data-assay-q]').forEach(q=>{const id=+q.dataset.assayQ,p=$('fb-'+id);setPressed(q,'[data-assay-answer]','assayAnswer',answers.get(id));p.dataset.state=answers.has(id)?(answers.get(id)?'correct':'retry'):'';p.textContent=answers.has(id)?(answers.get(id)?'Correct. ':tr('À revoir. ','Try again. '))+(lang()==='fr'?p.dataset.whyFr:p.dataset.whyEn):''});
}
root.querySelectorAll('[data-assay-answer]').forEach(b=>b.onclick=()=>{answers.set(+b.closest('[data-assay-q]').dataset.assayQ,b.dataset.assayAnswer==='true');render();persist()});
$('limit').oninput=()=>{render();persist()};$('qc').onchange=()=>{render();persist()};$('paper').onclick=()=>{$('limit').value='6';render();persist()};$('reset').onclick=()=>{progress.reset();restore();render()};new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});render();
