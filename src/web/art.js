const glyphs={
globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2C6 7 6 17 12 22 18 17 18 7 12 2Z',
book:'M12 6Q7 2 2 4v15q5-2 10 1 5-3 10-1V4Q17 2 12 6v14 M16 3V1',
folder:'M2 8V5a2 2 0 0 1 2-2h5l3 3h7a2 2 0 0 1 2 2v1 M2 9h20l-2.5 11h-17Z',
list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
pad:'M7 5h10q4 0 5 10t-7 1H9Q1 25 2 15T7 5Z M6 11h4M8 9v4m7-1h.3m2.3-2h.3',
full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
less:'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',prev:'M15 4l-8 8 8 8',next:'M9 4l8 8-8 8',close:'M5 5l14 14M5 19 19 5',
refresh:'M4 10a8 8 0 1 1 1 7M4 4v6h6'};
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>{b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon));b.setAttribute('aria-label',b.title||b.innerText)});
(()=>{
let seed=5139;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
let svg='<defs><linearGradient id="mist" x2="0" y2="1"><stop stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><circle cx="427" cy="108" r="35" fill="#c56b47" opacity=".78"/>';
for(let j=0;j<5;j++){
 let d='M-1 '+(220+j*40),noise=0;
 for(let x=-1;x<=656;x+=3){
 noise=noise*.85+rand()*6-3;
 let y=147+j*34+26*Math.sin(x/83+j*2)+14*Math.sin(x/32+j)+6*Math.cos(x/17)+noise-Math.pow(Math.abs(x-370)/370,2)*86;
 d+=' L'+x+' '+y.toFixed(1)
 }
 svg+='<path d="'+d+' V'+(220+j*40)+' H-1Z" fill="url(#mist)" opacity="'+(.15+j*.091)+'"/>';
}
svg+='<g fill="none" stroke="currentColor" stroke-width="1.8" opacity=".78"><path d="M269 67q10 0 12 6 2-8 13-10 M306 43q7 1 9 5 3-6 9-6 M245 50q6 0 8 5 2-6 8-7"/></g>';
for(let j=0;j<125;j++){let x=rand()*650,y=300+rand()*120;svg+='<path d="M'+x+' '+y+'h'+(6+rand()*90)+'" stroke="currentColor" opacity="'+(.035+rand()*.12)+'"/>'}
svg+='<g fill="currentColor"><path d="M355 340q30 5 65-1l-9 7h-45Z M391 290l-2 50h2Z M387 294q-6 24-24 40l24-2Z M395 306l13 25-13 2Z"/><path opacity=".48" d="M351 349h75l-32 2-39 1zM379 355h37l-19 2zM368 361h27l-13 2Z"/></g>';
for(let x=-6;x<226;x+=2+rand()*5){
 let y=310+x*.48+13*Math.sin(x/28),h=10+rand()*Math.max(5,74-x*.3);
 let d='M'+x+' '+(y-h);
 for(let k=1;k<9;k++)d+='l'+(-k*.8)+' '+h*.117+' '+k*.8+' '+(-h*.04);
 for(let k=8;k>0;k--)d+='l'+k*.8+' '+h*.04+' '+(-k*.8)+' '+(-h*.117);
 svg+='<g opacity=".76" fill="currentColor"><path d="'+d+'"/><path d="M'+x+' '+(y-h)+'l-1.6 '+h+'h3Z"/></g>'
}
svg+='<path d="M0 282Q38 312 77 325T179 390Q219 402 314 420H0Z" fill="currentColor" opacity=".85"/>';
document.getElementById('land').innerHTML=svg;
})();
