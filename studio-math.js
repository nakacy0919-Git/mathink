/* MathInk Studio: safe expression parser, linear relation verification and drawing assessment. */
(function(g){"use strict";
const norm=s=>String(s).replace(/[−–]/g,"-").replace(/×/g,"*").replace(/÷/g,"/").replace(/≤/g,"<=").replace(/≥/g,">=").replace(/[XY]/g,m=>m.toLowerCase()).replace(/²/g,"^2").replace(/³/g,"^3").replace(/\[/g,"(").replace(/\]/g,")").replace(/\{/g,"(").replace(/\}/g,")").replace(/\s+/g,"");
function parse(raw){
 const stack=[];for(const c of String(raw)){if("([{".includes(c))stack.push(c);else if(")]}".includes(c)&&stack.pop()!==({")":"(","]":"[","}":"{"})[c])throw Error("mismatched bracket")}if(stack.length)throw Error("unclosed bracket");
 const s=norm(raw);const re=/\d+(?:\.\d+)?|sin|cos|tan|sqrt|[xyπ√()+\-*/^|]/g;const t=s.match(re)||[];if(t.join("")!==s||t.length>100)throw Error("token");let i=0;
 function atom(){let a=t[i++];if(a==="("){let b=expr(0);if(t[i++]!==")")throw Error(")");return b}if(a==="|"){let b=expr(0);if(t[i++]!=="|")throw Error("|");return ["abs",b]}if(a==="+"||a==="-")return [a==="-"?"neg":"pos",expr(3)];if(["sin","cos","tan","sqrt","√"].includes(a))return [a==="√"?"sqrt":a,atom()];if(/^\d/.test(a||""))return ["n",Number(a)];if(a==="π")return ["n",Math.PI];if(a==="x"||a==="y")return [a];throw Error("atom")}
 function expr(min){let a=atom();while(i<t.length){let o=t[i],implicit=/^(?:\d|x|y|π|√|sqrt|sin|cos|tan|\()/.test(o);if(implicit)o="*";let p=({"+":1,"-":1,"*":2,"/":2,"^":4})[o];if(!p||p<min)break;if(!implicit)i++;a=[o,a,expr(o==="^"?p:p+1)]}return a}
 const a=expr(0);if(i!==t.length)throw Error("extra");return a
}
function value(a,x=0,y=0){const [o,b,c]=a;if(o==="n")return b;if(o==="x")return x;if(o==="y")return y;const v=value(b,x,y);if(o==="neg")return -v;if(o==="pos")return v;if(o==="sqrt")return Math.sqrt(v);if(o==="abs")return Math.abs(v);if(o==="sin")return Math.sin(v*Math.PI/180);if(o==="cos")return Math.cos(v*Math.PI/180);if(o==="tan")return Math.tan(v*Math.PI/180);const w=value(c,x,y);return o==="+"?v+w:o==="-"?v-w:o==="*"?v*w:o==="/"?v/w:v**w}
function affine(a){const [o,b,c]=a;if(o==="n")return [0,0,b];if(o==="x")return [1,0,0];if(o==="y")return [0,1,0];const u=affine(b);if(!u)return null;const constant=v=>v[0]===0&&v[1]===0;if(o==="neg")return u.map(v=>-v);if(o==="pos")return u;if(["sin","cos","tan","sqrt","abs"].includes(o))return constant(u)?[0,0,value(a)]:null;const v=affine(c);if(!v)return null;if(o==="+"||o==="-")return u.map((n,i)=>n+(o==="+"?1:-1)*v[i]);if(o==="*"&&(constant(u)||constant(v)))return constant(u)?v.map(n=>n*u[2]):u.map(n=>n*v[2]);if(o==="/"&&constant(v)&&v[2]!==0)return u.map(n=>n/v[2]);if(o==="^"&&constant(v)){if(v[2]===1)return u;if(v[2]===0)return [0,0,1];if(constant(u))return [0,0,value(a)]}return null}
function relation(s){const m=String(s).replace(/≤/g,"<=").replace(/≥/g,">=").match(/^(.+?)(<=|>=|=|<|>)(.+)$/);if(!m)return null;const a=affine(parse(m[1])),b=affine(parse(m[3]));if(!a||!b)return null;let v=a.map((n,i)=>n-b[i]),op=m[2];if(v.some(n=>!Number.isFinite(n)))return null;const j=v.findIndex(n=>Math.abs(n)>1e-9);if(j<0||j===2)return null;const k=v[j];v=v.map(n=>n/k);if(k<0)op=({"<":">",">":"<","<=":">=",">=":"<=","=":"="})[op];return {v,op}}
function equivalent(a,b){try{const x=relation(a),y=relation(b);return !!(x&&y&&x.op===y.op&&x.v.every((n,i)=>Math.abs(n-y.v[i])<1e-8))}catch{return false}}
function constant(a){const v=affine(a);if(v&&v[0]===0&&v[1]===0)return v[2];const [o,b,c]=a;if(o==="x"||o==="y")throw Error("variable");if(b&&Array.isArray(b))constant(b);if(c&&Array.isArray(c))constant(c);return value(a)}
function numberEqual(a,b){try{const x=constant(parse(a)),y=constant(parse(b));return Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-8}catch{return false}}
function expressionEqual(a,b){try{const x=affine(parse(a)),y=affine(parse(b));return !!(x&&y&&x.every((n,i)=>Math.abs(n-y[i])<1e-8))}catch{return false}}
function segmentDist(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/d)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function resample(paths,step=.12){const out=[];for(const path of paths){if(path.length<2)continue;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/step));for(let j=0;j<=n;j++)out.push({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n})}}return out}
function drawingScore(paths,segments,tol=.34){const ink=resample(paths);const target=segments.flatMap(([a,b])=>resample([[a,b]]));if(!ink.length||!target.length)return {correct:false,coverage:0,precision:0};const near=p=>segments.some(([a,b])=>segmentDist(p,a,b)<tol);const precision=ink.filter(near).length/ink.length;const coverage=target.filter(p=>ink.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<tol)).length/target.length;return {correct:coverage>=.88&&precision>=.9,coverage,precision}}
function graphSegments(f,lo=-4,hi=4,limit=5){const s=[];let last=null;for(let i=0;i<=160;i++){const x=lo+(hi-lo)*i/160,y=f(x);const p={x,y};if(Number.isFinite(y)&&Math.abs(y)<=limit){if(last&&Math.abs(y-last.y)<1)s.push([last,p]);last=p}else last=null}return s}
// A system has a unique solution. Validate each affine consequence, not the spelling of a model solution.
function systemRow(raw,solution){try{
 const s=String(raw).trim(),parts=s.split("=");if(parts.length<2||parts.length>3||parts.some(p=>!p.trim()))return null;
 const vectors=parts.map(p=>affine(parse(p)));if(vectors.some(v=>!v||v.some(x=>!Number.isFinite(x))))return null;
 const vals=vectors.map(v=>v[0]*solution.x+v[1]*solution.y+v[2]);if(vals.some(v=>!Number.isFinite(v)))return null;
 const valid=vals.every(v=>Math.abs(v-vals[0])<1e-8);const solved=[];
 if(valid){const literal={test:s=>/^[+-]?(?:\d+(?:\.\d+)?|\d+\/[1-9]\d*)$/.test(s)||/^\([+-]?\d+\/[1-9]\d*\)$/.test(s)};for(let i=0;i<parts.length;i++){const p=norm(parts[i]);if((p==="x"||p==="y")&&parts.some((z,j)=>j!==i&&literal.test(norm(z))))solved.push(p)}}
 return {valid,solved};
}catch{return null}}

g.MathInkStudioMath={systemRow,parse,value,equivalent,numberEqual,expressionEqual,drawingScore,graphSegments,norm};
})(typeof window==="undefined"?globalThis:window);