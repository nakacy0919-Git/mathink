/* Notebook layout and independent multi-step validation. Coordinates are in canvas-height units. */
(function(g){"use strict";
function box(paths){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(const p of paths)for(const [x,y] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {l,r,t,b,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2}}
function median(a){const v=a.slice().sort((a,b)=>a-b);return v[Math.floor(v.length/2)]}
function split(paths){
 const strokes=paths.filter(p=>p.length).map((p,i)=>({p,i,...box([p])}));if(!strokes.length)return [];
 const tall=strokes.filter(z=>z.h>.025),height=median(tall.map(z=>z.h))||.12;
 const core=strokes.filter(z=>z.h>=Math.max(.014,height*.43)).sort((a,b)=>a.cy-b.cy);
 const rows=[];
 for(const z of core){let best=null,dist=Infinity;for(const row of rows){const center=median(row.core.map(x=>x.cy)),h=median(row.core.map(x=>x.h));const d=Math.abs(z.cy-center);if(d<Math.max(.012,Math.min(height,h)*.60)&&d<dist){best=row;dist=d}}if(!best){best={core:[],all:[]};rows.push(best)}best.core.push(z);best.all.push(z)}
 if(!rows.length)rows.push({core:strokes.slice(),all:strokes.slice()});
 const included=new Set(rows.flatMap(row=>row.all.map(z=>z.i)));
 for(const z of strokes){if(included.has(z.i))continue;let best=null,score=Infinity;
  for(const row of rows){const c=median(row.core.map(x=>x.cy)),h=median(row.core.map(x=>x.h))||height;const dist=Math.abs(z.cy-c)/Math.max(.025,h);const near=Math.min(...row.core.map(x=>Math.max(x.l-z.r,z.l-x.r,0)))/Math.max(.025,h);const cost=dist+Math.min(near,3)*.06;if(cost<score){score=cost;best=row}}
  if(best)best.all.push(z)
 }
 return rows.map(row=>{const p=row.all.sort((a,b)=>a.i-b.i).map(z=>z.p);return {paths:p,...box(p)}}).sort((a,b)=>a.cy-b.cy);
}
function read(paths,context="algebra"){
 const spatial=g.MathInkSpatial;if(!spatial)return split(paths).map(row=>{const a=g.MathInkFreeInk?.recognize(row.paths,context);return {...row,text:a?.text||"",sure:!!a?.sure}});
 const {structures,rest}=spatial.structures(paths);
 const rows=split(rest);
 for(const part of structures){
  let best=null,score=Infinity;
  for(const row of rows){const gap=Math.max(row.l-part.r,part.l-row.r,0),overlap=Math.min(row.r,part.r)-Math.max(row.l,part.l),dy=Math.abs(row.cy-part.cy);
   const limit=Math.max(row.h*.55,part.h*.32)+.014;
   if(overlap>Math.min(row.w,part.w)*.12||dy>limit||gap>Math.max(.25,part.h*1.8,row.h*2.5))continue;
   const cost=dy/Math.max(limit,.01)+gap/Math.max(.25,part.h)*.20;if(cost<score){score=cost;best=row}}
  if(best){best.paths.push(...part.paths);Object.assign(best,box(best.paths))}else rows.push({...part,paths:part.paths.slice()});
 }
 return rows.sort((a,b)=>a.cy-b.cy).map(row=>{const a=spatial.read(row.paths,context);return {...row,...box(row.paths),text:a?.text||"",sure:!!a?.sure}})
}
function isFinal(s,q,M){if(!M.equivalent(s,q.goal))return false;const t=M.norm(s),m=t.match(/^(.+?)(<=|>=|=|<|>)(.+)$/);if(!m)return false;const literal=/^[+-]?(?:\d+(?:\.\d+)?|\d+\/[1-9]\d*)$/;return m[1]==="x"&&literal.test(m[3])||m[3]==="x"&&literal.test(m[1])}
function validate(rows,q,M=g.MathInkStudioMath){if(q.type==="system"){const solved=new Set();const out=rows.map(row=>{if(!row.sure||!row.text)return {...row,state:"uncertain"};const v=M.systemRow(row.text,q.solution);if(!v)return {...row,state:"uncertain"};if(!v.valid)return {...row,state:"review"};v.solved.forEach(x=>solved.add(x));return {...row,state:"good",solved:v.solved}});return {rows:out,complete:out.length>0&&out.every(r=>r.state==="good")&&solved.has("x")&&solved.has("y"),good:out.filter(r=>r.state==="good").length,solved:[...solved]};}const relation=q.type==="steps"||q.type==="ineq";
 const out=rows.map((row,i)=>{if(!row.sure||!row.text)return {...row,state:"uncertain"};const text=row.text;
  if(relation){
   if(!M.equivalent(text,text))return {...row,state:"uncertain"};
   if(!M.equivalent(text,q.base))return {...row,state:"review"};
   return {...row,state:"good",final:isFinal(text,q,M)};
  }
  const clean=text.replace(/^=/,""),parts=clean.split("=");const eq=q.type==="expr"?M.expressionEqual:M.numberEqual;
  if(!parts.every(p=>p&&eq(p,q.goal)))return {...row,state:"review"};
  return {...row,state:"good",final:i===rows.length-1};
 });
 return {rows:out,complete:out.length>0&&out.every(r=>r.state==="good")&&!!out.at(-1).final,good:out.filter(r=>r.state==="good").length};
}
g.MathInkNotebook={split,read,validate,isFinal};
})(typeof window==="undefined"?globalThis:window);