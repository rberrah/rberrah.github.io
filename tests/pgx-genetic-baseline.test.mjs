import test from 'node:test';
import assert from 'node:assert/strict';
import {phenotypeGeneticBaselineRows} from '../portal/pgx/case-game.mjs';
test('same relative inhibition has different absolute clearance loss and within-person AUC ratio',()=>{
const rows=phenotypeGeneticBaselineRows(); const expected=[[1,.5,1,.6,.4,5/3],[.5,.25,.6,.4,.2,1.5]]; const keys=['activity','remainingActivity','before','after','loss','ratio']; for(let i=0;i<2;i++)for(let j=0;j<keys.length;j++)assert.ok(Math.abs(rows[i][keys[j]]-expected[i][j])<1e-12,keys[j]); for(const row of rows){assert.ok(row.after<row.before);assert.ok(Math.abs(row.ratio*row.after-row.before)<1e-12);} assert.ok(rows[0].loss>rows[1].loss);assert.ok(rows[0].ratio>rows[1].ratio);
});
