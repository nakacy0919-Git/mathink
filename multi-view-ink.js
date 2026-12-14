/* MathInk multi-view expression recognition. No expected answer or grade is used in decoding. */
(function(g){"use strict";
const cache=new Map();
function key(paths,context){return context+"|"+JSON.stringify(paths)}
function box(paths){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(const p of paths)for(const [x,y] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {l,r,t,b,cx:(l+r)/2,cy:(t+b)/2}}
function syntax(s,context){if(!s||s.includes("?")||s.length>120)return false;try{
 const parts=String(s).split(/<=|>=|[=<>≤≥]/);
 if(context==="linear"&&(parts.length<2||parts.length>3))return false;
 if(parts.some(p=>!p))return false;
 for(const p of parts)g.MathInkStudioMath.parse(p);
 return true;
}catch{return false}}
function transform(paths,angle,shear,smooth){const b=box(paths),c=Math.cos(angle),s=Math.sin(angle);return paths.map(p=>p.map(([x,y],i)=>{
 if(smooth&&i>0&&i<p.length-1){x=(p[i-1][0]+2*x+p[i+1][0])/4;y=(p[i-1][1]+2*y+p[i+1][1])/4}
 const u=x-b.cx,v=y-b.cy;return [b.cx+c*u-s*v+shear*v,b.cy+s*u+c*v]
}))}
function decode(paths,context){return g.MathInkSpatial?.read(paths,context)||g.MathInkFreeInk?.recognize(paths,context)}
function candidates(paths,context="linear",force=false,primary=null){
 const id=key(paths,context),hit=cache.get(id);if(hit&&(!force||hit.full))return hit;
 const base=primary||decode(paths,context),initial={text:base?.text||"",sure:!!base?.sure};
 if(!force&&initial.sure&&syntax(initial.text,context)){const result={...initial,choices:[],full:false};remember(id,result);return result}
 const votes=new Map();
 function add(r,weight){if(!r||!syntax(r.text,context))return;const prev=votes.get(r.text)||{text:r.text,votes:0,strong:0,score:0};prev.votes++;prev.strong+=r.sure?1:0;prev.score+=weight*(r.sure?1:.25);votes.set(r.text,prev)}
 add(base,1.15);
 // Small changes in baseline and pen jitter. Whole expression re-recognition,
 // including segmentation; the exact original ink is kept for display.
 for(const [angle,shear,smooth] of [[.045,0,false],[-.045,0,false],[0,.12,true],[0,-.12,true]])add(decode(transform(paths,angle,shear,smooth),context),1);
 const rank=[...votes.values()].sort((a,b)=>b.score-a.score||b.strong-a.strong);
 const top=rank[0],runner=rank[1];
 // Never override a confident, syntactically valid original with a different
 // equation automatically. Even on a retry, alternatives are just proposals.
 const originalValid=initial.sure&&syntax(initial.text,context);
 const agreed=top&&top.strong>=3&&top.score-(runner?.score||0)>=1.75;
 const chosen=originalValid?initial:agreed?{text:top.text,sure:true}:{text:initial.text,sure:false};
 const result={...chosen,choices:rank.filter(x=>x.strong>=1).slice(0,4).map(x=>x.text),full:true};
 remember(id,result);return result
}
function remember(id,r){cache.set(id,r);if(cache.size>80)cache.delete(cache.keys().next().value)}
function clear(){cache.clear()}
g.MathInkMultiView={candidates,syntax,key,clear};
})(typeof window==="undefined"?globalThis:window);