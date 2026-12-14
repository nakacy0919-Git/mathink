/* MathInk middle school curriculum and exact answer comparison. */
(function(){
"use strict";
const units=[
{id:"signed",grade:1,name:"正負の数",icon:"±",en:"SIGNED NUMBERS",symbols:"+-",slots:4},
{id:"letters",grade:1,name:"文字と式",icon:"x",en:"ALGEBRA",symbols:"xyab+-",slots:7},
{id:"linear",grade:1,name:"一次方程式",icon:"x=",en:"EQUATIONS",symbols:"+-",slots:4},
{id:"polynomial",grade:2,name:"式の計算",icon:"2x",en:"EXPRESSIONS",symbols:"xy+-",slots:7},
{id:"system",grade:2,name:"連立方程式",icon:"{",en:"SYSTEMS",symbols:"+-",slots:4},
{id:"root",grade:3,name:"平方根",icon:"√",en:"SQUARE ROOTS",symbols:"√+-",slots:5},
{id:"quadratic",grade:3,name:"二次方程式",icon:"x²",en:"QUADRATICS",symbols:"+-",slots:4},
{id:"fraction",grade:1,name:"分数の計算",icon:"½",en:"FRACTIONS",symbols:"/+-",slots:6}
];
const map=Object.fromEntries(units.map(u=>[u.id,u]));
const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),nz=(n)=>{const x=rand(-n,n);return x||1};
const term=(n,v="")=>n===0?"0":(n===-1&&v?"-":n===1&&v?"":String(n))+v;
const sum=(a,b)=>a+(b.startsWith("-")?b:"+"+b);
const fmt=s=>String(s).replace(/-/g,"−");
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a||1}
function frac(n,d){const g=gcd(n,d);n/=g;d/=g;return d===1?String(n):n+"/"+d}
function systemQuestion(lv=1){const n=[0,5,9,12][lv]||5,x=nz(n),y=nz(n);
const choices=lv===1?[[1,1,1,-1],[1,1,2,1],[1,-1,1,2]]:lv===2?[[2,3,1,-2],[3,2,2,-1],[2,-1,3,1],[1,1,1,-1]]:[[3,-2,2,5],[4,3,-2,5],[5,-3,2,4],[2,3,4,-1]];
const [a,b,c,d]=choices[rand(0,choices.length-1)],e=a*x+b*y,f=c*x+d*y;
const equations=[fmt(sum(term(a,"x"),term(b,"y"))+"="+e),fmt(sum(term(c,"x"),term(d,"y"))+"="+f)];
return {equations,solution:{x,y},matrix:[[a,b,e],[c,d,f]],problem:equations.join("\n"),type:"system",prompt:equations.join("\n"),instruction:"加減法・代入法で解き、最後に x と y の値を両方書こう。"}}
function question(id,lv){
 const n=[0,5,9,15][lv]||5;let a,b,c,d,x,y;
 switch(id){
 case "signed":{a=nz(n);b=nz(n);const ops=lv===3?["+","−","×","÷"]:lv===2?["+","−","×"]:["+","−"];const op=ops[rand(0,ops.length-1)];if(op==="÷")a*=b;const rhs=b<0?"("+b+")":String(b);return {problem:fmt(a+op+rhs+" ="),answer:String(op==="+"?a+b:op==="−"?a-b:op==="×"?a*b:a/b),kind:"integer"}}
 case "letters":a=rand(1,n);b=rand(1,n);c=nz(n);return {problem:fmt(sum(term(a,"x"),term(b,"x"))+" ="),answer:term(a+b,"x"),kind:"linear"};
 case "linear":x=nz(n);a=rand(2,n);b=nz(n);return {problem:fmt(sum(term(a,"x"),String(b))+" = "+(a*x+b)+"\nx ="),answer:String(x),kind:"integer"};
 case "polynomial":a=rand(1,n);b=rand(1,n);c=rand(1,n);d=rand(1,n);return {problem:fmt("("+term(a,"x")+"+"+term(b,"y")+")\n+("+term(c,"x")+"+"+term(d,"y")+") ="),answer:sum(term(a+c,"x"),term(b+d,"y")),kind:"linear"};
 case "system":x=nz(n);y=nz(n);return {problem:fmt("x+y = "+(x+y)+"\nx−y = "+(x-y)+"\n"+(lv===1?"x":"y")+" ="),answer:String(lv===1?x:y),kind:"integer"};
 case "root":a=rand(2,n);if(lv===1)return {problem:"√"+a*a+" =",answer:String(a),kind:"root"};b=[2,3,5,7][rand(0,3)];return {problem:"√"+a*a*b+" =",answer:a+"√"+b,kind:"root"};
 case "quadratic":x=rand(2,n);return {problem:"x² = "+x*x+"\n(x > 0)　x =",answer:String(x),kind:"integer"};
 case "fraction":a=rand(1,n);b=rand(2,n+1);c=rand(1,n);return {problem:a+"/"+b+" + "+c+"/"+b+" =",answer:frac(a+c,b),kind:"fraction"};
 default:return null
 }
}
function normalize(s){return String(s).replace(/[−–]/g,"-").replace(/＋/g,"+").replace(/\s/g,"")}
function linear(s){s=normalize(s);if(!/^[+-]?(?:\d*[xyab]|\d+)(?:[+-](?:\d*[xyab]|\d+))*$/.test(s))return null;const out={x:0,y:0,a:0,b:0,c:0};for(const t of s.match(/[+-]?[^+-]+/g)){const m=t.match(/^([+-]?)(\d*)([xyab]?)$/);if(!m)return null;const [,sign,num,v]=m;out[v||"c"]+=(sign==="-"?-1:1)*(num?Number(num):1)}return out}
function rational(s){s=normalize(s);if(!/^[+-]?\d+(?:\/\d+)?$/.test(s))return null;const [n,d=1]=s.split("/").map(Number);return d?[n,d]:null}
function root(s){s=normalize(s);if(/^[+-]?\d+$/.test(s))return [Number(s),1];const m=s.match(/^([+-]?)(\d*)√(\d+)$/);if(!m)return null;let a=(m[1]==="-"?-1:1)*(m[2]?Number(m[2]):1),b=Number(m[3]);if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||b>100000000)return null;if(a===0||b===0)return [0,1];for(let i=2;i*i<=b;i++)while(b%(i*i)===0){a*=i;b/=i*i}return [a,b]}
function compare(raw,q){const s=normalize(raw),t=normalize(q.answer);if(q.kind==="linear"){const a=linear(s),b=linear(t);return a&&b?Object.keys(a).every(k=>a[k]===b[k]):false}if(q.kind==="fraction"){const a=rational(s),b=rational(t);return !!(a&&b&&a[0]*b[1]===b[0]*a[1])}if(q.kind==="root"){const a=root(s),b=root(t);return !!(a&&b&&a[0]===b[0]&&a[1]===b[1])}return /^[+-]?\d+$/.test(s)&&Number(s)===Number(t)}
window.MathInkCurriculum={units,map,question,compare,systemQuestion};
})();