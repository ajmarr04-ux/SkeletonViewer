import {chromium} from "playwright";
const S=process.argv[2];
const f=process.argv[3],port=process.argv[4];
const b=await chromium.launch();
for(const dpr of [1,2]){
const p=await b.newPage({viewport:{width:1000,height:700},deviceScaleFactor:dpr});
await p.goto(`http://localhost:${port}/?lod=high&debug&layers=b:on,r:on&sel=pulmonary_trunk&ghost=0`);
await p.waitForFunction(()=>window.__viewer?.box?.("pulmonary_trunk"),null,{timeout:90000});
await p.waitForTimeout(3000);
for(const id of ["pulmonary_trunk","ascending_aorta","humerus_left"]){
 await p.evaluate(i=>window.__viewer.select(i),id);
 await p.evaluate(i=>window.__viewer.frameBone(i,"anterior"),id);
 await p.waitForTimeout(1500);
 // find Match-view plane through the structure
 const at=await p.evaluate(i=>{const v=window.__viewer;const d="0.462,-0.308,-0.862";const bx=v.box(i);const c=(bx.min?bx.min.map((x,k)=>(x+bx.max[k])/2):[0,1,2].map(k=>(bx[0][k]+bx[1][k])/2));
  const g=a=>{v.setSection(`v:${a}:${d}`);const s=v.section();const q=s.plane??s;return q.normal.reduce((t,n,k)=>t+n*c[k],q.constant)};
  const a=g(0),e=g(1);const t=a/(a-e);v.setSection(`v:${t.toFixed(4)}:${d}`);return t},id);
 await p.waitForTimeout(1200);
 await p.screenshot({path:`${S}/o-${id}-f${f}-d${dpr}.png`,clip:{x:200,y:0,width:450,height:600}});
}
await p.close();}
await b.close();
