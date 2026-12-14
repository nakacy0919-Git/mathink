/* Whole-line handwriting: spatial stroke grouping, geometry and trained digit recognition. */
(function(g){"use strict";
function bounds(p){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(const [x,y] of p.flat()){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {l,r,t,b,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2}}
function len(p){let n=0;for(let i=1;i<p.length;i++)n+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return n}
function line(p){const a=p[0],b=p.at(-1),dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);return {dx,dy,d,straight:d/Math.max(len(p),1e-6)}}
function group(paths){const p=paths.filter(p=>p.length).map(p=>({paths:[p],...bounds([p])}));if(!p.length)return [];
const heights=p.map(a=>a.h).filter(h=>h>.025).sort((a,b)=>a-b);const h=heights.length?heights[Math.floor(heights.length*.65)]:.2;
const gap=Math.max(.012,h*.09);p.sort((a,b)=>a.l-b.l);
const groups=[];for(const a of p){let best=null,score=-Infinity;for(const z of groups){const overlap=Math.min(a.r,z.r)-Math.max(a.l,z.l),vgap=Math.max(a.t-z.b,z.t-a.b,0),hd=Math.abs(a.cx-z.cx);const narrow=Math.min(a.w,z.w)<h*.13;const attach=overlap>=Math.min(a.w,z.w)*.23&&overlap>=-gap || narrow&&hd<h*.28&&overlap>=-gap;const close=vgap<h*.72;
const horizontal=z=>z.paths.length===1&&z.w>h*.22&&z.h<Math.max(.006,z.w*.25)&&line(z.paths[0]).straight>.82;
const mixed=horizontal(a)!==horizontal(z);const sign=horizontal(a)?a:horizontal(z)?z:null,other=sign===a?z:a;
const leading=sign&&mixed&&sign.l<other.l-h*.10&&sign.cx<other.cx-h*.10&&overlap<Math.min(sign.w,other.w)*.78&&other.h>h*.42&&other.w>h*.22&&sign.cy>other.t+other.h*.23&&sign.cy<other.b-other.h*.17;
const cap=sign&&mixed&&other.h>h*.65&&other.w>h*.20&&other.w<other.h*.65&&sign.cy>=other.t-other.h*.13&&sign.cy<=other.t+other.h*.29&&sign.l>=other.l-other.h*.12&&sign.l<=other.r+other.h*.08&&sign.r>other.r-other.h*.10;
if((attach||cap)&&close&&!leading&&overlap>score){score=overlap;best=z}}
if(best){best.paths.push(...a.paths);Object.assign(best,bounds(best.paths))}else groups.push(a)}
// Recover a detached '=' when short neighbouring letters distort the global
// character height estimate. Pair based on the bars' own geometry.
for(let i=0;i<groups.length;i++){const a=groups[i];if(a.paths.length!==1)continue;const la=line(a.paths[0]);if(la.straight<.78||a.h>a.w*.33)continue;
 let best=-1,score=Infinity;for(let j=i+1;j<groups.length;j++){const b=groups[j];if(b.paths.length!==1)continue;const lb=line(b.paths[0]);if(lb.straight<.78||b.h>b.w*.33)continue;
 const w=Math.min(a.w,b.w),W=Math.max(a.w,b.w),dy=Math.abs(a.cy-b.cy),overlap=Math.min(a.r,b.r)-Math.max(a.l,b.l);
 if(w<W*.60||overlap<w*.65||Math.abs(a.cx-b.cx)>w*.24||dy<w*.11||dy>w*.70)continue;
 const k=dy/w+Math.abs(a.cx-b.cx)/w;if(k<score){best=j;score=k}}
 if(best>=0){a.paths.push(...groups[best].paths);Object.assign(a,bounds(a.paths));groups.splice(best,1)}
}
return groups.sort((a,b)=>a.cx-b.cx)}
function crosses(a,b){for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){const p=a[i-1],q=b[j-1],u=[a[i][0]-p[0],a[i][1]-p[1]],v=[b[j][0]-q[0],b[j][1]-q[1]],d=u[0]*v[1]-u[1]*v[0];if(Math.abs(d)<1e-10)continue;const dx=q[0]-p[0],dy=q[1]-p[1],t=(dx*v[1]-dy*v[0])/d,k=(dx*u[1]-dy*u[0])/d;if(t>=-.04&&t<=1.04&&k>=-.04&&k<=1.04)return true}return false}

// Cross-shaped glyphs: evaluate four arms independently of pen direction, size,
// stroke order or the expected mathematical answer.
function crossShape(paths){
 if(paths.length<1||paths.length>2||paths.some(p=>p.length<2))return false;
 const b=bounds(paths),w=b.w,h=b.h;if(w<1e-5||h<1e-5||w/h<.32||w/h>2.8)return false;
 const pp=paths.map(p=>p.map(([x,y])=>[(x-b.l)/w,(y-b.t)/h]));
 const corner=p=>p[0]<.34?(p[1]<.34?0:p[1]>.66?2:-1):p[0]>.66?(p[1]<.34?1:p[1]>.66?3:-1):-1;
 function diagonal(p){
  const a=corner(p[0]),z=corner(p.at(-1));if(a<0||z<0||(a^z)!==3)return -1;
  const sign=a===0||a===3?0:1;
  const chord=line(p);
  if(chord.straight<.55)return -1;
  // Segment projection rather than raw point density: fast Pencil strokes may
  // have only two points at the centre.
  let centre=Infinity,off=0,total=0;
  for(let i=1;i<p.length;i++){const A=p[i-1],B=p[i],dx=B[0]-A[0],dy=B[1]-A[1],d=dx*dx+dy*dy;if(!d)continue;
   const t=Math.max(0,Math.min(1,((.5-A[0])*dx+(.5-A[1])*dy)/d));centre=Math.min(centre,Math.hypot(A[0]+t*dx-.5,A[1]+t*dy-.5));
   const l=Math.sqrt(d),x=(A[0]+B[0])/2,y=(A[1]+B[1])/2;off+=l*Math.abs(sign?x+y-1:x-y);total+=l;
  }
  return centre<.24&&off/Math.max(total,1e-6)<.29?sign:-1;
 }
 if(pp.length===2){const a=diagonal(pp[0]),c=diagonal(pp[1]);return a>=0&&c>=0&&a!==c}
 const p=pp[0],start=corner(p[0]),end=corner(p.at(-1));if(start<0||end<0||start===end||(start^end)===3||p.length<4)return false;
 // Connected X: two diagonals with a short connector along a side. A closed
 // figure-eight and a diagonal with only a retrace are not accepted.
 if(len(p)>4.65||len(p)<2.35)return false;
 for(let i=1;i<p.length-2;i++){
  if(corner(p[i])!==(start^3))continue;
  const a=diagonal(p.slice(0,i+1));if(a<0)continue;
  for(let j=i+1;j<p.length-1;j++){
   if(corner(p[j])!==(end^3))continue;
   const c=diagonal(p.slice(j));if(c<0||a===c)continue;
   const link=p.slice(i,j+1);if(len(link)>1.55)continue;
   const k=start^3,m=end^3,sameX=(k&1)===(m&1),side=sameX?(k&1):(k>>1);
   if(link.every(v=>Math.abs(v[sameX?0:1]-side)<.36))return true;
  }
 }
 return false;
}

function classify(z,scale,context){const p=z.paths,box=z,w=box.w,h=box.h,span=Math.max(w,h),q=p.map(line),H=q.map((a,i)=>({a,i})).filter(({a})=>a.straight>.78&&Math.abs(a.dy)<Math.abs(a.dx)*.36&&Math.abs(a.dx)>scale*.19);
const V=q.map((a,i)=>({a,i})).filter(({a})=>a.straight>.82&&Math.abs(a.dx)<Math.abs(a.dy)*.28&&Math.abs(a.dy)>scale*.35);
const D=q.filter(a=>a.straight>.82&&Math.abs(a.dx)>scale*.16&&Math.abs(a.dy)>scale*.22);
if(span<scale*.13)return {text:".",sure:true};
if(p.length===2&&H.length===2&&h>scale*.10&&w>scale*.26)return {text:"=",sure:true};
if(context==="linear"&&p.length===2){const [a,b]=q;const u=bounds([p[0]]),v=bounds([p[1]]),overlap=Math.min(u.r,v.r)-Math.max(u.l,v.l);if(a.straight>.72&&b.straight>.72&&Math.abs(a.dx)>scale*.13&&Math.abs(b.dx)>scale*.13&&Math.abs(a.dy)<Math.abs(a.dx)*.55&&Math.abs(b.dy)<Math.abs(b.dx)*.55&&overlap>Math.min(u.w,v.w)*.30&&Math.abs(u.cy-v.cy)>scale*.065&&Math.abs(u.cy-v.cy)<scale*.62)return {text:"=",sure:true}}
if(p.length===2&&H.length===1&&V.length===1){const a=bounds([p[H[0].i]]),b=bounds([p[V[0].i]]);if(b.cx>a.l+a.w*.16&&b.cx<a.r-a.w*.16&&a.cy>b.t+b.h*.17&&a.cy<b.b-b.h*.17)return {text:"+",sure:true}}
if(crossShape(p)&&w>scale*.10&&h>scale*.10)return {text:context==="numeric"?"×":"x",sure:true,cross:true};
if(p.length===2&&D.length===2&&D[0].dx*D[0].dy*D[1].dx*D[1].dy<0){const a=bounds([p[0]]),b=bounds([p[1]]);if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>w*.25&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>h*.25)return {text:context==="numeric"?"×":"x",sure:true}}
// A y has two upper arms meeting at a fork and a descending tail.
if(context!=="numeric"&&p.length===2&&h>scale*.35&&w>scale*.20){
 for(let i=0;i<2;i++){
  const arm=p[i],tail=p[1-i],a=arm[0],b=arm.at(-1),v=arm.reduce((u,z)=>z[1]>u[1]?z:u,arm[0]),tb=bounds([tail]);
  const fork=v[1]-Math.max(a[1],b[1])>h*.23&&Math.abs(a[0]-b[0])>w*.48&&v[0]>Math.min(a[0],b[0])+w*.14&&v[0]<Math.max(a[0],b[0])-w*.14;
  const end=tail[0][1]<tail.at(-1)[1]?tail[0]:tail.at(-1),bottom=tail[0][1]>tail.at(-1)[1]?tail[0]:tail.at(-1);
  if(fork&&Math.hypot(end[0]-v[0],end[1]-v[1])<h*.28&&bottom[1]-v[1]>h*.22&&tb.h>h*.26)return {text:"y",sure:true};
 }
}
// Curved two-stroke x (common textbook handwriting): opposite diagonals with an interior crossing.
if(p.length===2&&w>scale*.24&&h>scale*.27){
 const [a,b]=q;const u=bounds([p[0]]),v=bounds([p[1]]);
 const opposite=a.dx*a.dy*b.dx*b.dy<0&&Math.abs(a.dx)>w*.45&&Math.abs(b.dx)>w*.45&&Math.abs(a.dy)>h*.45&&Math.abs(b.dy)>h*.45;
 const overlapX=Math.min(u.r,v.r)-Math.max(u.l,v.l),overlapY=Math.min(u.b,v.b)-Math.max(u.t,v.t);
 if(opposite&&overlapX>w*.4&&overlapY>h*.4&&a.straight>.38&&b.straight>.38)return {text:context==="numeric"?"×":"x",sure:true}
}
if(context==="linear"&&p.length===2&&h>scale*.22&&w>scale*.20){const [a,b]=q;const u=bounds([p[0]]),v=bounds([p[1]]);if(a.dx*a.dy*b.dx*b.dy<0&&Math.min(u.w,v.w)>w*.35&&Math.min(u.h,v.h)>h*.40&&crosses(p[0],p[1]))return {text:"x",sure:true}}
if(p.length===1&&H.length===1&&w>h*2.5)return {text:"-",sure:true};
if(p.length===3&&H.length===1&&p.filter(a=>Math.max(bounds([a]).w,bounds([a]).h)<scale*.15).length===2)return {text:"÷",sure:true};
const normalized=p.map(st=>st.map(([x,y])=>[(x-box.l)/span*.74+.13,(y-box.t)/span*.74+.13]));
const allowed=context==="linear"?"xy+-=/√()[]{}<>≤≥|^":context==="numeric"?"+-=/√()[]{}<>≤≥|^π×÷.":"xysincota+-=/√()[]{}<>≤≥|^π×÷.";const sym=g.MathInkStudioSymbol?.(normalized,allowed);
const digit=g.MathInkDigitRecognize?.(normalized);
if(p.length===1&&V.length===1)return {text:"1",sure:true,vertical:true};
if(context==="linear"&&p.length===1&&h>scale*.48&&w<h*.40&&Math.abs(q[0].dy)>h*.82&&q[0].straight>.66&&digit?.digit===1&&digit.confidence>.65)return {text:"1",sure:true};
if(context==="linear"&&digit&&digit.confidence>.92&&digit.margin>.60&&digit.votes===3)return {text:String(digit.digit),sure:true};
if(context==="linear"&&p.length===1&&h>scale*.55&&w<h*.66){
 const path=p[0],aspect=w/h;
 // Normalize narrow digits at several aspect ratios. Require agreement, not the expected answer.
 const variants=[.48,.60,.73].map(a=>g.MathInkDigitRecognize?.(path.length>2?[path.map(([x,y])=>[(x-box.cx)*a/Math.max(aspect,.04),y-box.cy])]:p)).filter(Boolean);
 const rank=Array(10).fill(0);for(const d of [digit,...variants].filter(Boolean))for(const a of d.alternatives)rank[a.d]+=a.p;
 const sorted=rank.map((v,d)=>({v,d})).sort((a,b)=>b.v-a.v),top=sorted[0],margin=top.v-sorted[1].v;
 if(top.v>=2.6&&margin>=1.35&&[1,7,9].includes(top.d)&&(!(sym&&sym.label==="("&&sym.distance<2.0)))return {text:String(top.d),sure:true};
 if(digit?.digit===1&&aspect<.40&&Math.abs(q[0].dy)>h*.78&&q[0].straight>.70&&digit.confidence>=.45&&(!sym||sym.distance>2.0))return {text:"1",sure:true};
}
if(sym&&sym.label!=="."&&sym.label!=="|"&&sym.distance<4.8&&sym.margin>.7&&(!digit||digit.confidence<.83||sym.distance<1.35&&sym.margin>1.7))return {text:sym.label,sure:true};
if(digit&&digit.confidence>=.78&&digit.margin>=.32&&digit.votes>=2)return {text:String(digit.digit),sure:true};
if(sym&&sym.label!=="."&&sym.label!=="|"&&sym.distance<6&&sym.margin>1.1)return {text:sym.label,sure:true};
return {text:"?",sure:false}}
function recognize(paths,context="algebra"){let restore=null;if(context==="linear"&&paths.length){const b=bounds(paths),hs=paths.map(p=>bounds([p]).h).filter(h=>h>b.h*.24).sort((a,b)=>a-b),h=hs[Math.floor(hs.length*.65)]||b.h;if(h>1e-6){const k=.20/h;restore={k,l:b.l,t:b.t};paths=paths.map(p=>p.map(([x,y])=>[(x-b.l)*k+b.l,(y-b.t)*k+b.t]));}}const zs=group(paths);if(!zs.length)return null;const hs=zs.map(z=>z.h).filter(h=>h>.025).sort((a,b)=>a-b),scale=hs[Math.floor(hs.length*.68)]||.2;
const tokens=zs.map(z=>({...classify(z,scale,context),box:z}));
// Paired vertical strokes around an expression denote absolute value, not 1.
if(tokens.length>=3&&tokens[0].vertical&&tokens.at(-1).vertical&&tokens[0].box.h>=scale*.9&&tokens.at(-1).box.h>=scale*.9&&tokens[0].box.h>scale*1.13&&tokens.at(-1).box.h>scale*1.13){tokens[0].text=tokens.at(-1).text="|"}
let text="",last=null;for(const a of tokens){const z=a.box;if(last&&/^[0-9xy)]$/.test(last.text)&&/^[0-9]$/.test(a.text)&&z.h<last.box.h*.68&&z.b<last.box.t+last.box.h*.52)text+="^";text+=a.text;last=a}
if(restore){const {k,l,t}=restore;for(const token of tokens){const ps=token.box.paths.map(p=>p.map(([x,y])=>[(x-l)/k+l,(y-t)/k+t]));token.box={paths:ps,...bounds(ps)}}}return {text,sure:tokens.every(t=>t.sure),count:tokens.length,tokens}}
// Explicit cell boundaries remove the need for within-cell character grouping.
function recognizeCell(paths,context="linear",scale=.12){const p=paths.filter(p=>p.length);if(!p.length)return null;const b={paths:p,...bounds(p)};return {...classify(b,Math.max(.012,scale),context),box:b}}
g.MathInkFreeInk={group,recognize,crossShape,recognizeCell};
})(typeof window==="undefined"?globalThis:window);