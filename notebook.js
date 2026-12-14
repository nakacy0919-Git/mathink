/* Notebook layout and independent multi-step validation. Coordinates are in canvas-height units. */
(function(g){"use strict";
function box(paths){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(const p of paths)for(const [x,y] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {l,r,t,b,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2}}
function median(a){const v=a.slice().sort((a,b)=>a-b);return v[Math.floor(v.length/2)]}
// Establish rows from the tallest strokes and use vertical overlap.
function split(paths){
 const strokes=paths.filter(p=>p.length).map((p,i)=>({p,i,...box([p])}));if(!strokes.length)return [];
 const height=median(strokes.map(z=>z.h).filter(h=>h>.012))||.1;
 const core=strokes.filter(z=>z.h>=Math.max(.009,height*.38)).sort((a,b)=>b.h-a.h);
 const rows=[];
 for(const z of core){let best=null,score=-Infinity;
  for(const row of rows){const t=median(row.core.map(x=>x.t)),b=median(row.core.map(x=>x.b)),c=(t+b)/2,h=b-t;
   const overlap=Math.min(z.b,b)-Math.max(z.t,t),dy=Math.abs(z.cy-c);
   if((overlap>=Math.min(z.h,h)*.35&&dy<Math.max(height,h)*.85)||(dy<height*.48)){
    const fit=overlap/Math.max(.009,Math.min(z.h,h))-dy/Math.max(height,h)*.4;if(fit>score){score=fit;best=row}
   }
  }
  if(!best){best={core:[],all:[]};rows.push(best)}best.core.push(z);best.all.push(z);
 }
 if(!rows.length)rows.push({core:strokes.slice(),all:strokes.slice()});
 const included=new Set(rows.flatMap(row=>row.all.map(z=>z.i)));
 for(const z of strokes){if(included.has(z.i))continue;let best=null,score=Infinity;
  for(const row of rows){const c=median(row.core.map(x=>x.cy)),h=median(row.core.map(x=>x.h))||height;const near=Math.min(...row.core.map(x=>Math.max(x.l-z.r,z.l-x.r,0)));const cost=Math.abs(z.cy-c)/Math.max(.012,h)+Math.min(near/Math.max(.012,h),3)*.08;if(cost<score){score=cost;best=row}}
  if(best)best.all.push(z)
 }
 return rows.map(row=>{const p=row.all.sort((a,b)=>a.i-b.i).map(z=>z.p);return {paths:p,...box(p)}}).sort((a,b)=>a.cy-b.cy);
}
function ruled(paths,count=4){const bands=Array.from({length:count},()=>[]);const step=1/count;
 for(const p of paths){if(!p.length)continue;const b=box([p]);let best=0,score=-Infinity;for(let i=0;i<count;i++){const lo=i*step,hi=(i+1)*step,overlap=Math.max(0,Math.min(b.b,hi)-Math.max(b.t,lo));const mid=(lo+hi)/2;const value=overlap/Math.max(b.h,.0001)-Math.abs(b.cy-mid)/step*.12;if(value>score){score=value;best=i}}bands[best].push(p)}
 return bands.flatMap((p,i)=>p.length?[{paths:p,...box(p),lane:i,cy:(i+.5)*step}]:[]);
}
function readRuled(paths,context="linear",count=4){return ruled(paths,count).map(row=>{const a=g.MathInkSpatial?.read(row.paths,context)||g.MathInkFreeInk?.recognize(row.paths,context);return {...row,text:a?.text||"",sure:!!a?.sure}})}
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
function isFinal(s,q,M){if(!M.equivalent(s,q.goal))return false;const t=M.norm(s),m=t.match(/^(.+?)(<=|>=|=|<|>)(.+)$/);if(!m)return false;const literal={test:s=>/^[+-]?(?:\d+(?:\.\d+)?|\d+\/[1-9]\d*)$/.test(s)||/^\([+-]?\d+\/[1-9]\d*\)$/.test(s)};return m[1]==="x"&&literal.test(m[3])||m[3]==="x"&&literal.test(m[1])}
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
g.MathInkNotebook={split,read,ruled,readRuled,validate,isFinal};
})(typeof window==="undefined"?globalThis:window);