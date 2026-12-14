/* MathInk spatial math: fraction bars and radical roofs, independent of expected answer. */
(function(g){"use strict";
function box(ps){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(const p of ps)for(const [x,y] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {l,r,t,b,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2}}
function straight(p){let len=0;for(let i=1;i<p.length;i++)len+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);const a=p[0],b=p.at(-1);return Math.hypot(b[0]-a[0],b[1]-a[1])/Math.max(len,1e-8)}
const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
// Root hook and roof are detected from geometry rather than the digit classifier.
function hook(p){
 if(p.length<3)return null;
 for(const z of [p,p.slice().reverse()]){
  const b=box([z]);if(b.h<.012||b.w<b.h*.20)continue;
  let low=0;for(let i=1;i<z.length;i++)if(z[i][1]>z[low][1])low=i;
  if(low===0||low===z.length-1)continue;
  const v=z[low],start=z[0];let top=-1;
  for(let i=low+1;i<z.length;i++){
   const q=z[i];if(v[1]-q[1]<b.h*.68||q[0]-v[0]<b.h*.10||q[0]-v[0]>b.h*1.3)continue;
   if(i===z.length-1||z.at(-1)[0]-q[0]>=b.h*.10&&Math.abs(z.at(-1)[1]-q[1])<b.h*.34){top=i;break}
  }
  if(top<0||v[1]-start[1]<b.h*.10||v[0]<start[0]-b.h*.10||v[0]-start[0]>b.h*.8||start[1]-z[top][1]<b.h*.12)continue;
  const rise=z.slice(low,top+1);if(straight(rise)<.65)continue;
  let reverseX=0;for(let i=1;i<=top;i++)reverseX+=Math.max(0,z[i-1][0]-z[i][0]);if(reverseX>b.h*.16)continue;
  const t=z[top],end=z.at(-1),roof=z.slice(top),hasRoof=end[0]-t[0]>=b.h*.20&&box([roof]).h<=b.h*.37&&straight(roof)>.67;
  if(top!==z.length-1&&!hasRoof)continue;
  return {left:t[0],right:hasRoof?end[0]:t[0],top:t[1],endY:end[1],bottom:v[1],h:v[1]-t[1],hasRoof};
 }
 return null
}
function radicalParts(items,used=new Set()){
 const results=[],reserved=new Set(used);
 for(const z of items){if(reserved.has(z.i))continue;
  const r=hook(z.p);if(!r)continue;
  let roof=null,right=r.right,endY=r.endY;
  if(!r.hasRoof){
   const choices=items.filter(a=>a.i!==z.i&&!reserved.has(a.i)&&a.w>r.h*.20&&a.h<a.w*.36&&straight(a.p)>.74&&Math.abs(a.l-r.left)<r.h*.30&&Math.abs(a.cy-r.top)<r.h*.26&&a.r>r.left+r.h*.20).sort((a,b)=>Math.abs(a.l-r.left)+Math.abs(a.cy-r.top)-Math.abs(b.l-r.left)-Math.abs(b.cy-r.top));
   if(!choices.length)continue;roof=choices[0];right=roof.r;endY=roof.cy;
  }
  const slope=(endY-r.top)/Math.max(right-r.left,.001),roofY=x=>r.top+slope*(x-r.left);
  const inside=items.filter(a=>a.i!==z.i&&a!==roof&&!reserved.has(a.i)&&a.cx>=r.left-r.h*.05&&a.cx<=right+r.h*.13&&a.l>=r.left-r.h*.28&&a.r<=right+r.h*.35&&a.t>=roofY(a.cx)-r.h*.24&&a.cy>roofY(a.cx)+r.h*.09&&a.cy<r.bottom+r.h*.28&&a.b<=r.bottom+r.h*.55);
  const ids=[z,...(roof?[roof]:[]),...inside];if(!inside.length||!inside.some(a=>a.h>=r.h*.24))continue;
  ids.forEach(a=>reserved.add(a.i));const ps=ids.map(a=>a.p);
  results.push({kind:"root",inside:inside.map(a=>a.p),paths:ps,hook:r,...box(ps)});
 }
 return results
}
function structures(paths){const items=paths.filter(p=>p.length).map((p,i)=>({p,i,...box([p])}));const h=med(items.map(x=>x.h).filter(x=>x>.018))||.1;const used=new Set(),out=[];
 for(const part of radicalParts(items)){out.push(part);for(const a of items)if(part.paths.includes(a.p))used.add(a.i)}
 const bars=items.filter(z=>z.w>Math.max(.035,h*.65)&&z.h<z.w*.12&&straight(z.p)>.90).sort((a,b)=>b.w-a.w);
 for(const bar of bars){if(used.has(bar.i))continue;
  const inX=z=>z.cx>=bar.l-h*.12&&z.cx<=bar.r+h*.12&&z.l>=bar.l-h*.32&&z.r<=bar.r+h*.32;
  const above=items.filter(z=>z.i!==bar.i&&!used.has(z.i)&&inX(z)&&z.cy<bar.cy-h*.13&&z.b<=bar.cy+h*.10&&bar.cy-z.b<h*.95&&bar.cy-z.cy<h*1.65);
  const below=items.filter(z=>z.i!==bar.i&&!used.has(z.i)&&inX(z)&&z.cy>bar.cy+h*.13&&z.t>=bar.cy-h*.10&&z.t-bar.cy<h*.95&&z.cy-bar.cy<h*1.65);
  if(!above.some(z=>z.h>h*.42)||!below.some(z=>z.h>h*.42))continue;
  const a=box(above.map(z=>z.p)),b=box(below.map(z=>z.p));
  if(Math.abs(a.cx-b.cx)>Math.max(h*.55,bar.w*.40)||Math.abs(a.cx-bar.cx)>bar.w*.60||Math.abs(b.cx-bar.cx)>bar.w*.60)continue;
  const ids=[bar,...above,...below];ids.forEach(z=>used.add(z.i));out.push({kind:"fraction",num:above.map(z=>z.p),den:below.map(z=>z.p),paths:ids.map(z=>z.p),...box(ids.map(z=>z.p))});
 }
 return {structures:out,rest:items.filter(x=>!used.has(x.i)).map(x=>x.p)};
}
function read(paths,context="algebra",depth=0){if(!paths.length||depth>3)return null;const {structures:parts,rest}=structures(paths);if(!parts.length)return g.MathInkFreeInk?.recognize(paths,context);
 const tokens=[];for(const p of parts){let a,b;if(p.kind==="fraction"){a=read(p.num,context,depth+1);b=read(p.den,context,depth+1);if(!a||!b)return null;const simple=t=>/^[+-]?\d+$/.test(t)?t:"("+t+")";tokens.push({text:simple(a.text)+"/"+simple(b.text),sure:a.sure&&b.sure,box:p})}else{a=read(p.inside,context,depth+1);const digits=digitRun(p.inside,true);if(digits?.sure&&/^\d+$/.test(a?.text||"")&&digits.text===a.text)a=digits;else if(digits?.sure&&(!a?.sure||a.text.includes("?"))&&context==="numeric")a=digits;if(!a)return null;tokens.push({text:/^\d+$/.test(a.text)?"√"+a.text:"√("+a.text+")",sure:a.sure,box:p})}}
 if(rest.length){const a=g.MathInkFreeInk?.recognize(rest,context);if(!a)return null;tokens.push(...a.tokens)}
 tokens.sort((a,b)=>a.box.cx-b.box.cx);return {text:tokens.map(t=>t.text).join(""),sure:tokens.every(t=>t.sure),tokens,count:tokens.length};
}

// Fraction-specific recognizer. The bar is a spatial separator, not a character.
// Numeric subexpressions use the trained digit model without competing alphabet labels.
function digitRun(paths,rootMode=false){
 const items=paths.filter(p=>p.length).map(p=>({p,...box([p])}));if(!items.length)return null;
 const all=box(paths),h=all.h;if(h<.012)return null;
 const parent=items.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
 const distanceToSegment=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
 const near=(a,b)=>{let d=Infinity;for(const p of a.p)for(const q of b.p)d=Math.min(d,Math.hypot(p[0]-q[0],p[1]-q[1]));if(rootMode){for(const [u,v] of [[a,b],[b,a]])for(const p of u.p)for(let k=1;k<v.p.length;k++)d=Math.min(d,distanceToSegment(p,v.p[k-1],v.p[k]))}return d};
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j],overlap=Math.min(a.r,b.r)-Math.max(a.l,b.l),minW=Math.min(a.w,b.w),vgap=Math.max(a.t-b.b,b.t-a.b,0),gap=Math.max(a.l-b.r,b.l-a.r,0);
  const full=a.h>h*.69&&b.h>h*.69;
  if(vgap<h*.15&&overlap>=Math.max(.006,minW*.20)&&Math.abs(a.cx-b.cx)<h*.80||(!full&&gap<h*.17&&near(a,b)<h*.23)||(!full&&overlap>=-h*.08&&Math.abs(a.cx-b.cx)<h*.20&&vgap<h*.18)||(rootMode&&vgap<h*.10&&overlap>=-h*.04&&near(a,b)<h*.13&&Math.abs(a.cx-b.cx)<h*.50&&Math.min(a.w,b.w)<h*.18))parent[find(j)]=find(i);
 }
 const clusters=new Map();items.forEach((a,i)=>{const k=find(i);if(!clusters.has(k))clusters.set(k,[]);clusters.get(k).push(a.p)});
 const groups=[...clusters.values()].sort((a,b)=>box(a).cx-box(b).cx);
 const out=[];
 for(const ps of groups){const b=box(ps),span=Math.max(b.w,b.h);if(span<.012)return null;const p=ps.map(st=>st.map(([x,y])=>[(x-b.l)/span*.74+.13,(y-b.t)/span*.74+.13]));const d=g.MathInkDigitRecognize?.(p);
  if(!d)return null;
  let chosen=d.digit,sure=d.confidence>=.77&&d.margin>=.30&&d.votes>=2;
  if(rootMode&&b.w/b.h<.82&&b.w/b.h>.12&&ps.length===1){
   const aspect=b.w/b.h,variants=[.52,.68,.80].map(a=>g.MathInkDigitRecognize?.(p.map(st=>st.map(([x,y])=>[(x-.5)*a/aspect+.5,y])))).filter(Boolean);
   const scores=Array(10).fill(0);for(const m of [d,...variants])for(const v of m.alternatives)scores[v.d]+=v.p;
   const rank=scores.map((v,d)=>({v,d})).sort((a,b)=>b.v-a.v);
   if(rank[0].v>=2.8&&rank[0].v-rank[1].v>=1.5&&(!sure||rank[0].d===chosen||d.confidence<.94)){chosen=rank[0].d;sure=true}
  }
  if(rootMode&&ps.length===1&&[5,6].includes(chosen)){
   let p=ps[0];if(p[0][1]>p.at(-1)[1])p=p.slice().reverse();
   const end=p.at(-1),threshold=b.h*.13;
   if(p[0][1]<b.t+b.h*.25&&end[1]>b.t+b.h*.46){
    for(let k=2;k<p.length-4;k++){
     if(distanceToSegment(end,p[k-1],p[k])>threshold)continue;
     const loop=p.slice(k),bb=box([loop]);if(bb.h<b.h*.29||bb.w<b.w*.52||bb.t<b.t+b.h*.30)continue;
     let area=0;for(let j=0;j<loop.length;j++){const u=loop[j],v=loop[(j+1)%loop.length];area+=u[0]*v[1]-u[1]*v[0]}
     if(Math.abs(area)/2>=b.w*b.h*.10){chosen=6;sure=true;break}
    }
   }
  }
  out.push({text:String(chosen),sure,confidence:d.confidence,box:b});
 }
 return {text:out.map(x=>x.text).join(""),sure:out.every(x=>x.sure),tokens:out};
}
function readFraction(paths){
 const items=paths.filter(p=>p.length).map((p,i)=>({p,i,...box([p])}));if(!items.length)return null;
 const full=box(paths);const bars=items.filter(z=>z.w>=Math.max(.023,full.w*.37)&&z.h<=Math.max(.006,z.w*.22)&&straight(z.p)>=.80).sort((a,b)=>b.w-a.w);
 // A complete fraction must contain a bar with digit-height ink on BOTH sides.
 for(const bar of bars){
  const above=[],below=[],outside=[];for(const z of items){if(z===bar)continue;
    if(z.cx<bar.l-bar.w*.30||z.cx>bar.r+bar.w*.30){outside.push(z);continue}
    if(z.cy<bar.cy&&z.b<=bar.cy+bar.w*.09)above.push(z.p);else if(z.cy>bar.cy&&z.t>=bar.cy-bar.w*.09)below.push(z.p);else outside.push(z)
  }
  if(!above.length||!below.length||outside.length)continue;
  const a=box(above),b=box(below);
  if(a.h<.018||b.h<.018||Math.abs(a.cx-b.cx)>bar.w*.67||Math.max(a.w,b.w)>bar.w*1.65||bar.cy-a.b>Math.max(a.h,b.h)*1.2||b.t-bar.cy>Math.max(a.h,b.h)*1.2)continue;
  const n=digitRun(above),d=digitRun(below);if(!n||!d)continue;
  return {text:n.text+"/"+d.text,sure:n.sure&&d.sure,kind:"fraction",numerator:n,denominator:d};
 }
 // Without a complete bar structure, do not mistake an unfinished numerator for a final fraction.
 if(bars.length)return {text:"",sure:false,incomplete:true};
 const whole=digitRun(paths);return whole?{...whole,kind:"integer"}:null;
}


// Square-root course: a root, its coefficient, and the digits underneath are independent.
function readRoot(paths){
 const items=paths.filter(p=>p.length).map((p,i)=>({p,i,...box([p])}));if(!items.length)return null;
 const parts=radicalParts(items);
 if(parts.length!==1){
  if(parts.length>1)return {text:"",sure:false};
  const generic=g.MathInkFreeInk?.recognize(paths,"numeric"),digits=digitRun(paths);
  const unfinished=items.some(z=>{const r=hook(z.p);return r&&(r.hasRoof||!generic?.sure||!/^\d+$/.test(generic.text))});
  if(unfinished)return {text:"",sure:false,incomplete:true};
  if(generic?.sure&&/^[+-]?\d+$/.test(generic.text))return {...generic,kind:"integer"};
  if(digits?.sure&&/^\d+$/.test(digits.text)&&(!generic?.sure||generic.text===digits.text))return {...digits,kind:"integer"};
  return {text:"",sure:false};
 }
 const r=parts[0],remaining=items.filter(z=>!r.paths.includes(z.p));
 // Do not silently absorb trailing ink or an incomplete radicand.
 if(remaining.some(z=>z.cx>=r.hook.left||z.r>r.hook.left+r.hook.h*.12||z.cy<r.t-r.hook.h*.20||z.cy>r.b+r.hook.h*.20))return {text:"",sure:false};
 const rad=digitRun(r.inside,true);if(!rad||!rad.sure||!/^\d+$/.test(rad.text))return {text:"",sure:false};
 let prefix="";
 if(remaining.length){
  const minus=remaining.filter(z=>z.w>r.hook.h*.20&&z.h<z.w*.23&&straight(z.p)>.83);
  if(minus.length>1||minus.length&&remaining.some(z=>z!==minus[0]&&z.cx<minus[0].cx))return {text:"",sure:false};
  const rest=remaining.filter(z=>!minus.includes(z)).map(z=>z.p);
  if(rest.length){const n=digitRun(rest,true);if(!n?.sure)return {text:"",sure:false};prefix=n.text}
  if(minus.length)prefix="-"+prefix;
 }
 return {text:prefix+"√"+rad.text,sure:true,kind:"root"};
}

function format(el,text){el.replaceChildren();const s=String(text).replace(/−/g,"-");const re=/(\d+\/\d+|√(?:\d+|\([^()]+\))|\^\d+|[xyXYab])/g;
 function node(cls,txt){const n=document.createElement("span");n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
 let i=0;for(const m of s.matchAll(re)){if(m.index>i)el.append(document.createTextNode(s.slice(i,m.index).replace(/-/g,"−")));const t=m[0];if(/^\d+\/\d+$/.test(t)){const [a,b]=t.split("/"),f=node("mi-fraction");f.setAttribute("aria-label",a+"/"+b);f.append(node("mi-num",a),node("mi-den",b));el.append(f)}else if(t[0]==="√"){const f=node("mi-root"),v=t.slice(1);f.append(node("mi-radical","√"),node("mi-radicand",v.startsWith("(")?v.slice(1,-1):v));el.append(f)}else if(t[0]==="^"){const n=document.createElement("sup");n.textContent=t.slice(1);el.append(n)}else el.append(node("math-var",t));i=m.index+t.length}if(i<s.length)el.append(document.createTextNode(s.slice(i).replace(/-/g,"−")))}
g.MathInkSpatial={structures,read,format,readFraction,readRoot,digitRun};
})(typeof window==="undefined"?globalThis:window);