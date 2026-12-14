/* Fixed grid: independent cells and rows. No expected answer is used in recognition. */
(function(g){"use strict";
function box(paths){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(const p of paths)for(const [x,y] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {l,r,t,b,cx:(l+r)/2,cy:(t+b)/2,w:r-l,h:b-t}}
function locate(p,aspect,rows,cols){const b=box([p]);return [Math.min(rows-1,Math.max(0,Math.floor(b.cy*rows))),Math.min(cols-1,Math.max(0,Math.floor(b.cx*cols/aspect)))];}
function cells(paths,aspect,rows,cols){const grid=Array.from({length:rows},()=>Array.from({length:cols},()=>[]));for(const p of paths){if(!p.length)continue;const [r,c]=locate(p,aspect,rows,cols);grid[r][c].push(p)}return grid}
function inequality(paths){
 if(paths.length!==1||paths[0].length<3)return null;
 const p=paths[0],b=box(paths),a=p[0],z=p.at(-1);if(b.w<.012||b.h<.018||b.w/b.h<.28||b.w/b.h>1.7)return null;
 if(Math.abs(a[0]-z[0])>b.w*.25||Math.abs(a[1]-z[1])<b.h*.76)return null;
 for(const dir of [-1,1]){const edge=dir===1?b.r:b.l,side=dir===1?b.l:b.r;
 if(Math.abs(a[0]-side)>b.w*.24||Math.abs(z[0]-side)>b.w*.24)continue;
 const i=p.findIndex(v=>Math.abs(v[0]-edge)<b.w*.12&&v[1]>b.t+b.h*.28&&v[1]<b.b-b.h*.28);
 if(i<1||i>=p.length-1)continue;
 const straight=q=>{let n=0;for(let j=1;j<q.length;j++)n+=Math.hypot(q[j][0]-q[j-1][0],q[j][1]-q[j-1][1]);return Math.hypot(q[0][0]-q.at(-1)[0],q[0][1]-q.at(-1)[1])/Math.max(n,1e-9)};
 if(straight(p.slice(0,i+1))>.84&&straight(p.slice(i))>.84)return dir===1?">":"<";
 }return null;
}
function readCell(paths,context,scale){
 const spatial=g.MathInkSpatial,ink=g.MathInkFreeInk;
 const b=box(paths),k=.5/Math.max(b.w,b.h,.02),normalized=paths.map(p=>p.map(([x,y])=>[(x-b.l)*k,(y-b.t)*k]));
 const structure=spatial?.structures(normalized);
 if(structure?.structures.length){let a;
 if(structure.structures.length===1&&structure.structures[0].kind==="fraction"&&!structure.rest.length){const f=spatial.readFraction(normalized);if(f?.kind==="fraction")a=f}
 if(structure.structures.length===1&&structure.structures[0].kind==="root"){const root=spatial.readRoot(normalized);if(root?.kind==="root")a=root}
 a=a||spatial.read(normalized,context);if(a&&/[√/]/.test(a.text))return {text:a.text,sure:a.sure,structured:true}}
 const sign=inequality(paths);if(sign)return {text:sign,sure:true};
 const a=ink?.recognizeCell(paths,context,scale);
 return a?{text:a.text,sure:a.sure}:{text:"?",sure:false};
}
function read(paths,aspect,rows=4,cols=12,context="linear"){
 if(!Number.isFinite(aspect)||aspect<=0||!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows>12||cols>24)return [];
 const grid=cells(paths,aspect,rows,cols),out=[],scale=Math.min(aspect/cols,1/rows)*.70;
 for(let i=0;i<rows;i++){const occupied=grid[i].flatMap((p,c)=>p.length?[{c,paths:p,...readCell(p,context,scale)}]:[]);if(!occupied.length)continue;
 const text=occupied.map(a=>a.structured&&a.text.includes("/")?"("+a.text+")":a.text).join("");
 const rowPaths=occupied.flatMap(a=>a.paths);out.push({paths:rowPaths,...box(rowPaths),lane:i,cy:(i+.5)/rows,text,sure:occupied.every(a=>a.sure),cells:occupied.map(({c,text,sure})=>({c,text,sure}))});
 }return out
}
g.MathInkGrid={locate,cells,read,readCell};
})(typeof window==="undefined"?globalThis:window);