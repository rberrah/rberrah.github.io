// Exact probabilities in two binary structural examples, not fitted patient data.
export function colliderExample({strength=1,effect=0,selected=1}={}){
 if(![0,.5,1].includes(strength)||![-.08,0,.08].includes(effect)||![0,1].includes(selected))throw new RangeError('Invalid collider settings');
 const cells=[];
 for(const a of [0,1])for(const u of [0,1]){
  const s=.1+.4*strength*(a+u),risk=.1+.5*u+effect*a;
  cells.push({a,u,risk,selection:s,mass:.25*(selected?s:1-s)});
 }
 const arms=[0,1].map(a=>{const g=cells.filter(c=>c.a===a),mass=g.reduce((s,c)=>s+c.mass,0);return {a,mass,severity:g.reduce((s,c)=>s+c.u*c.mass,0)/mass,risk:g.reduce((s,c)=>s+c.risk*c.mass,0)/mass};});
 return {cells,arms,truth:effect,selectedContrast:arms[1].risk-arms[0].risk,selectedMass:arms[0].mass+arms[1].mass};
}
export function mediatorExample({strength=1,direct=-.08,mediatorEffect=.4}={}){
 if(![0,.5,1].includes(strength)||![-.08,0,.08].includes(direct)||![0,.2,.4].includes(mediatorEffect))throw new RangeError('Invalid mediator settings');
 const q=[.2,.2+.6*strength],risks=[0,1].map(a=>[0,1].map(m=>.1+direct*a+mediatorEffect*m));
 const natural=[0,1].map(a=>(1-q[a])*risks[a][0]+q[a]*risks[a][1]);
 const controlled=[0,1].map(m=>risks[1][m]-risks[0][m]),indirect=(q[1]-q[0])*mediatorEffect;
 return {q,risks,natural,controlled,total:natural[1]-natural[0],direct,indirect};
}
