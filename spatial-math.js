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
function format(el,text){el.replaceChildren();const s=String(text).replace(/−/g,"-");const re=/(\d+\/\d+|√(?:\d+|\([^()]+\))|\^\d+|[xyXYab])/g;
 function node(cls,txt){const n=document.createElement("span");n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
 let i=0;for(const m of s.matchAll(re)){if(m.index>i)el.append(document.createTextNode(s.slice(i,m.index).replace(/-/g,"−")));const t=m[0];if(/^\d+\/\d+$/.test(t)){const [a,b]=t.split("/"),f=node("mi-fraction");f.setAttribute("aria-label",a+"/"+b);f.append(node("mi-num",a),node("mi-den",b));el.append(f)}else if(t[0]==="√"){const f=node("mi-root"),v=t.slice(1);f.append(node("mi-radical","√"),node("mi-radicand",v.startsWith("(")?v.slice(1,-1):v));el.append(f)}else if(t[0]==="^"){const n=document.createElement("sup");n.textContent=t.slice(1);el.append(n)}else el.append(node("math-var",t));i=m.index+t.length}if(i<s.length)el.append(document.createTextNode(s.slice(i).replace(/-/g,"−")))}
g.MathInkSpatial={structures,read,format};
})(typeof window==="undefined"?globalThis:window);