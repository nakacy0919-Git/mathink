/* MathInk spatial math: fraction bars and radical roofs, independent of expected answer. */
(function(g){"use strict";
function box(ps){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(const p of ps)for(const [x,y] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {l,r,t,b,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2}}
function straight(p){let len=0;for(let i=1;i<p.length;i++)len+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);const a=p[0],b=p.at(-1);return Math.hypot(b[0]-a[0],b[1]-a[1])/Math.max(len,1e-8)}
const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
function radical(p){if(p.length<4)return null;let z=p.slice();if(z[0][0]>z.at(-1)[0])z.reverse();const b=box([z]);if(b.h<.025||b.w<b.h*.65)return null;
 const tail=z.at(-1);let peak=-1;for(let i=2;i<z.length-1;i++){if(z[i][1]<b.t+b.h*.20&&tail[0]-z[i][0]>b.h*.25&&Math.abs(tail[1]-z[i][1])<b.h*.25){peak=i;break}}
 if(peak<0)return null;const top=z[peak],pre=z.slice(0,peak);const low=pre.reduce((a,v)=>v[1]>a[1]?v:a,pre[0]);if(low[1]-top[1]<b.h*.60||low[0]>=top[0]||low[1]-z[0][1]<b.h*.13||top[0]-low[0]<b.h*.12)return null;
 const roof=z.slice(peak);if(straight(roof)<.8||box([roof]).h>b.h*.28)return null;
 return {left:top[0],right:tail[0],top:(top[1]+tail[1])/2,bottom:b.b,box:b};
}
function structures(paths){const items=paths.filter(p=>p.length).map((p,i)=>({p,i,...box([p])}));const h=med(items.map(x=>x.h).filter(x=>x>.018))||.1;const used=new Set(),out=[];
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
 for(const z of items){if(used.has(z.i))continue;const r=radical(z.p);if(!r)continue;const inside=items.filter(a=>a.i!==z.i&&!used.has(a.i)&&a.cx>=r.left&&a.cx<=r.right+h*.15&&a.t>=r.top-h*.10&&a.b<=r.bottom+h*.33&&a.h>h*.22);
  if(!inside.length)continue;const ids=[z,...inside];ids.forEach(a=>used.add(a.i));out.push({kind:"root",inside:inside.map(a=>a.p),paths:ids.map(a=>a.p),...box(ids.map(a=>a.p))});
 }
 return {structures:out,rest:items.filter(x=>!used.has(x.i)).map(x=>x.p)};
}
function read(paths,context="algebra",depth=0){if(!paths.length||depth>3)return null;const {structures:parts,rest}=structures(paths);if(!parts.length)return g.MathInkFreeInk?.recognize(paths,context);
 const tokens=[];for(const p of parts){let a,b;if(p.kind==="fraction"){a=read(p.num,context,depth+1);b=read(p.den,context,depth+1);if(!a||!b)return null;const simple=t=>/^[+-]?\d+$/.test(t)?t:"("+t+")";tokens.push({text:simple(a.text)+"/"+simple(b.text),sure:a.sure&&b.sure,box:p})}else{a=read(p.inside,context,depth+1);if(!a)return null;tokens.push({text:/^\d+$/.test(a.text)?"√"+a.text:"√("+a.text+")",sure:a.sure,box:p})}}
 if(rest.length){const a=g.MathInkFreeInk?.recognize(rest,context);if(!a)return null;tokens.push(...a.tokens)}
 tokens.sort((a,b)=>a.box.cx-b.box.cx);return {text:tokens.map(t=>t.text).join(""),sure:tokens.every(t=>t.sure),tokens,count:tokens.length};
}

// Fraction-specific recognizer. The bar is a spatial separator, not a character.
// Numeric subexpressions use the trained digit model without competing alphabet labels.
function digitRun(paths){
 const items=paths.filter(p=>p.length).map(p=>({p,...box([p])}));if(!items.length)return null;
 const all=box(paths),h=all.h;if(h<.012)return null;
 const parent=items.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
 const near=(a,b)=>{let d=Infinity;for(const p of a.p)for(const q of b.p)d=Math.min(d,Math.hypot(p[0]-q[0],p[1]-q[1]));return d};
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j],overlap=Math.min(a.r,b.r)-Math.max(a.l,b.l),minW=Math.min(a.w,b.w),vgap=Math.max(a.t-b.b,b.t-a.b,0),gap=Math.max(a.l-b.r,b.l-a.r,0);
  const full=a.h>h*.69&&b.h>h*.69;
  if(vgap<h*.15&&overlap>=Math.max(.006,minW*.20)&&Math.abs(a.cx-b.cx)<h*.80||(!full&&gap<h*.17&&near(a,b)<h*.23)||(!full&&overlap>=-h*.08&&Math.abs(a.cx-b.cx)<h*.20&&vgap<h*.18))parent[find(j)]=find(i);
 }
 const clusters=new Map();items.forEach((a,i)=>{const k=find(i);if(!clusters.has(k))clusters.set(k,[]);clusters.get(k).push(a.p)});
 const groups=[...clusters.values()].sort((a,b)=>box(a).cx-box(b).cx);
 const out=[];
 for(const ps of groups){const b=box(ps),span=Math.max(b.w,b.h);if(span<.012)return null;const p=ps.map(st=>st.map(([x,y])=>[(x-b.l)/span*.74+.13,(y-b.t)/span*.74+.13]));const d=g.MathInkDigitRecognize?.(p);
  if(!d)return null;out.push({text:String(d.digit),sure:d.confidence>=.77&&d.margin>=.30&&d.votes>=2,confidence:d.confidence,box:b});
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

function format(el,text){el.replaceChildren();const s=String(text).replace(/−/g,"-");const re=/(\d+\/\d+|√(?:\d+|\([^()]+\))|\^\d+|[xyXYab])/g;
 function node(cls,txt){const n=document.createElement("span");n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
 let i=0;for(const m of s.matchAll(re)){if(m.index>i)el.append(document.createTextNode(s.slice(i,m.index).replace(/-/g,"−")));const t=m[0];if(/^\d+\/\d+$/.test(t)){const [a,b]=t.split("/"),f=node("mi-fraction");f.setAttribute("aria-label",a+"/"+b);f.append(node("mi-num",a),node("mi-den",b));el.append(f)}else if(t[0]==="√"){const f=node("mi-root"),v=t.slice(1);f.append(node("mi-radical","√"),node("mi-radicand",v.startsWith("(")?v.slice(1,-1):v));el.append(f)}else if(t[0]==="^"){const n=document.createElement("sup");n.textContent=t.slice(1);el.append(n)}else el.append(node("math-var",t));i=m.index+t.length}if(i<s.length)el.append(document.createTextNode(s.slice(i).replace(/-/g,"−")))}
g.MathInkSpatial={structures,read,format,readFraction,digitRun};
})(typeof window==="undefined"?globalThis:window);