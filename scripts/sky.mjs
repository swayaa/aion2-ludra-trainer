// Original layered vector landscape. Run with node scripts/sky.mjs.
import {writeFileSync} from 'node:fs';
let seed=758;
const rand=n=>(seed=seed*16807%2147483647)/2147483647*n;
let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#060921"/><stop offset=".35" stop-color="#282458"/><stop offset=".6" stop-color="#8758ad"/><stop offset=".76" stop-color="#f8a88d"/><stop offset="1" stop-color="#181c48"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#fff5ec"/><stop offset=".31" stop-color="#ffbef5" stop-opacity=".85"/><stop offset=".68" stop-color="#9c7efe" stop-opacity=".37"/><stop offset="1" stop-color="#7654fe" stop-opacity="0"/></radialGradient>
<linearGradient id="fog" x2="0" y2="1"><stop stop-color="#36265c"/><stop offset="1" stop-color="#ca86cb"/></linearGradient>
<linearGradient id="veil" x2="0" y2="1"><stop stop-color="#050819" stop-opacity="0"/><stop offset="1" stop-color="#050819"/></linearGradient>
<linearGradient id="fall" x2="0" y2="1"><stop stop-color="#fff0eb"/><stop offset="1" stop-color="#9c9bff" stop-opacity="0"/></linearGradient>
</defs><path fill="url(#sky)" d="M0 0H1600V1000H0Z"/>`;
function path(d,f,o=1){s+='<path d="'+d+'" fill="'+f+'" opacity="'+o+'"/>';}
function circle(x,y,r,f,stroke='none',w=1){s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';}
for(let i=0;i<720;i++)circle(rand(1600),rand(745),rand(1.4),'#ede1ff');
for(let i=0;i<50;i++){
 const x=rand(1600),y=100+rand(570),r=2+rand(7);
 path(`M${x} ${y-r}l1 ${r-1} 4 1 -4 1 -1 ${r} -1 -${r} -4 -1 4 -1Z`,'#fff5cd');
}
s+='<g transform="translate(485 488)">';
circle(0,0,490,'url(#halo)');
for(const r of [172,180,212,218,285])circle(0,0,r,'none','#ffe1b290',r===180?3:1);
for(let i=0;i<72;i++){
 s+='<g transform="rotate('+i*5+')">';
 path('M-1 -212h2v'+(i%3?5:12)+'h-2Z','#ffeecc');
 if(!(i%9))path('M0 -253L7 -218L0 -195L-7 -218Z','#ffe8aa');
 s+='</g>';
}
circle(0,0,164,'#453281','#fff8e4',5);circle(0,0,161,'url(#halo)');
path('M0 -372L3 -45L0 190L-3 -45Z','#fff7db');
path('M-400 4L0 0L400 4L0 6Z','#fff5ca');
s+='</g>';
for(let i=0;i<85;i++){
 const x=rand(1540)-100,y=420+rand(360);
 path(`M${x} ${y}l${rand(360)} -${rand(25)} -60 10 110 0Z`,'#ffded7',.15);
}
function tower(x,y,h,w,col){
 s+='<g transform="translate('+x+' '+y+') scale('+w/30+' '+h/100+')">';
 path('M-20 1L-14 -14L-12 -57L-19 -66L-11 -64L-6 -83L0 -104L6 -83L11 -64L19 -66L12 -57L14 -14L20 1Z',col);
 path('M0 -104L6 -83L11 -64L3 -67Z','#cf96d9');
 path('M1 -54L4 -48L3 -22L0 -22Z','#ffdfb8');s+='</g>';
}
for(let i=0;i<3;i++){
 const base=790+i*55;
 for(let x=-70;x<1580;x+=65){
 const y=base-rand(140)-Math.min(210,Math.abs(485-x)*.35);
 path(`M${x-110} ${base}L${x} ${y}l28 66 12 -14 48 110V1000H${x-110}Z`,['#7c579d','#503e82','url(#fog)'][i]);
 if(i===1&&rand(1)<.45)tower(x,y+24,rand(155),18,'#503e82');
 }
}
function island(x,y,k){
 s+='<g transform="translate('+x+' '+y+') scale('+k+')">';
 for(let i=0;i<19;i++){const a=rand(232)-116; tower(a,-7,44+rand(108)*(1-Math.abs(a)/150),12+rand(21),'#40306a');}
 for(let i=-2;i<=2;i++)tower(i*43,0,225-Math.abs(i)*68,37,'#211d4b');
 path('M-160 0L-94 -24L-62 -14L0 -32L70 -19L121 -22L166 0L107 41L91 79L48 71L5 166L-51 88L-89 84L-120 36Z','#211d49');
 for(let i=0;i<38;i++){
 const a=rand(260)-130,h=rand(95)+20-Math.abs(a)*.23;
 path(`M${a} 0l${rand(35)} 14 -${rand(40)} ${h}Z`,i%2?'#4a376e':'#171635');
 }
 for(const a of [-95,-91,64,70,72])path(`M${a} 1h${rand(5)+2}l4 242h-14Z`,'url(#fall)');
 s+='</g>';
}
island(742,433,.36);island(189,460,.48);island(485,637,1.05);
for(const flip of [false,true]){
 s+='<g transform="'+(flip?'translate(978 0) scale(-1 1)':'translate(0 0)')+'">';
 path('M-700 80L-5 245L40 504L88 558L120 732L220 786L296 1000H-700Z','#121432');
 for(let i=0;i<10;i++){let x=rand(194)-15;tower(x,735+x*.75,rand(230)+95,rand(46)+19,'#10122f');}
 for(let i=0;i<42;i++){
 const x=rand(340),y=664+x*.69+rand(90);
 path(`M${x} ${y}l-62 45 -68 234h180Z`,i%3?'#10102a':'#171737');
 }
 s+='</g>';
}
path('M0 600H1600V1000H0Z','url(#veil)');
for(let i=0;i<85;i++)circle(rand(950),690+rand(300),rand(2),'#f4b779');
writeFileSync('public/sky.svg',(s+'</svg>').replace(/\d+\.\d{3,}/g,v=>Number(v).toFixed(1)));
