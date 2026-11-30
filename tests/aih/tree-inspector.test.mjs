import assert from 'node:assert/strict';
import {rng,metrics} from '../../portal/aih/src/model.mjs';
import {ensembleData,ensembleTree,ensembleTreePredict,ensembleSplitSearch,ensembleBagTrees,ensemblePath,ensembleFit} from '../../portal/aih/src/ensemble.mjs';
let n=0;const ck=v=>{assert.ok(v);n++};
const exact=Array.from({length:48},(_,i)=>({id:i,x:[i,0],y:+(i>=24)}));
const s=ensembleSplitSearch(exact,[0,1],12,true);
ck(s.best.cut===23.5);ck(s.gain===12);ck(s.candidates.every(c=>c.nLeft>=12&&c.nRight>=12));
for(const scenario of ['linear','interaction'])for(const depth of [1,3,5]){
 const {train,validation}=ensembleData(20261128,scenario),tree=ensembleTree(train,depth,rng(20261128),2,12,true),plain=ensembleTree(train,depth,rng(20261128));
 function visit(node){if('mean' in node){ck(node.mean===node.nodeMean);return;}const c=node.candidates.find(c=>c.j===node.j&&c.cut===node.cut);ck(!!c);ck(Math.abs(c.gain-node.gain)<1e-12);ck(node.candidates.every(v=>v.gain<=node.gain+1e-12));ck(node.n===node.left.n+node.right.n);ck(Math.abs(node.n*node.impurity-node.left.n*node.left.impurity-node.right.n*node.right.impurity-node.gain)<1e-8);visit(node.left);visit(node.right);}
 visit(tree);
 for(const row of validation.slice(0,20)){ck(ensemblePath(tree,row.x).p===ensembleTreePredict(plain,row.x));}
 for(const family of ['bagging','forest']){const trees=ensembleBagTrees(train,depth,20261128,family,true),f=ensembleFit(train,family,depth,20261128);ck(trees.length===24);ck(trees.every(t=>t.unique>0&&t.unique<=600));for(const row of validation.slice(0,10)){const p=trees.reduce((s,t)=>s+ensembleTreePredict(t.tree,row.x),0)/24;ck(p===f(row.x));}}
}
console.log(n+' tree inspector assertions passed');
