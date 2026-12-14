const engine=(()=>{
 let c,inks=[],txt=[],data=[],seed=91,frames=[],pen,offsets;
 const env={
 sine:Math.sin,next:()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),
 code:i=>i<1000000?(data[i]||0):pen[Math.floor(i/1000000)-1][i%1000000],
 wave:(x,y)=>offsets.push(x,y),
 frame:(offset,x,y,s,opacity)=>frames.push({offset,opacity,transform:'translate3d('+x+'px,'+y+'px,0) scale('+s+')'}),
 start(k){c.beginPath();c.fillStyle=inks[k]},point(x,y){c.lineTo(x,y)},close(){c.closePath();c.fill()},
 disc(x,y,r,k){c.fillStyle=inks[k];c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()},
 rect(x,y,w,h,r,k){
 c.fillStyle=inks[k];if(!r||!c.roundRect){c.fillRect(x,y,w,h);return}
 c.beginPath();c.roundRect(x+0.7,y+0.7,w-1.4,h-1.4,r);c.fill();
 if(k===13){c.lineWidth=1.5;c.strokeStyle=inks[14];c.stroke()}},
 label(i,x,y,w,s,k){
 if(!txt[i])return;
 c.font=(i<500?'600 ':'500 ')+s+'px -apple-system,BlinkMacSystemFont,"SF Pro Display",Inter,"Segoe UI",sans-serif';
 c.textAlign=i<500?'center':'left';c.fillStyle=inks[k];
 let t=txt[i];if(i>=500&&c.measureText(t).width>w){
 let a=Array.from(t),lo=0,hi=a.length;while(hi>lo){const j=(lo+hi+1)>>1;if(c.measureText(a.slice(0,j).join('')+'…').width>w)hi=j-1;else lo=j}t=a.slice(0,lo).join('')+'…'}
 c.fillText(t,x,y+.5,w)}
 };
 let mod;
 try{mod=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob('__BASE64__'),v=>v.charCodeAt(0))),{env}).exports}catch{return null}
 function sky(context,w,h,x,y,r,lite){
 c=context;seed=91;const gradient=(a,b)=>{let g=c.createLinearGradient(0,0,0,h*.8);g.addColorStop(0,a);g.addColorStop(1,b);return g};
 inks=[gradient('#f4f0e9','#ffc991'),'#ff8639','#f8bb89','#ec9f68','#cf7951','#965448','#593b37','#2c2729'];
 mod.landscape(w,h,x,y,r,+!!lite)
 }
 function curve(x,y,s){frames=[];mod.transition(x,y,s,28);return frames}
 function path(o){
 const p=o.p,n=p.length>>1,u=new Float32Array(n),v=new Float32Array(n);
 for(let j=0;j<n;j++){let i=j*2,l=Math.max(0,i-2),r=Math.min(p.length-2,i+2),dx=p[r]-p[l],dy=p[r+1]-p[l+1],len=Math.hypot(dx,dy)||1;u[j]=dx/len;v[j]=dy/len}
 pen=[o.force,u,v];offsets=[];mod.ribbon(n,o.w);pen=null;
 const a=[],b=[];for(let i=0;i<n*2;i+=2){a.push(round(p[i]+offsets[i]),round(p[i+1]+offsets[i+1]));b[2*n-i-2]=round(p[i]-offsets[i]);b[2*n-i-1]=round(p[i+1]-offsets[i+1])}
 return smoothPath(a)+smoothPath(b).replace('M','L')+'Z'
 }
 let surface;
 function month(){
 const grid=$('grid'),w=grid.clientWidth,h=grid.clientHeight;if(!w||!h||!rows)return;
 const cells=grid.querySelectorAll('.cell');if(cells.length!==7*rows)return;
 const ratio=Math.min(devicePixelRatio,db.lite?1.25:2),accent=accents[db.prefs.theme]||'#ff813e';
 surface??=Object.assign(document.createElement('canvas'),{id:'surface'});surface.setAttribute('aria-hidden','true');
 if(surface.parentElement!==grid)grid.append(surface);
 if(surface.width!==Math.round(w*ratio)||surface.height!==Math.round(h*ratio)){surface.width=Math.round(w*ratio);surface.height=Math.round(h*ratio)}
 c=surface.getContext('2d',{alpha:false});c.setTransform(ratio,0,0,ratio,0,0);c.fillStyle='#353638';c.fillRect(0,0,w,h);c.textBaseline='middle';
 inks=[];Object.assign(inks,{10:'#1b1c20',11:'#202126',12:'#24252a',13:'#2a292a',14:accent,15:'#f5f5f6',16:'#77787f',18:'#17181b'});
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,accent+'55');g.addColorStop(1,accent+'20');inks[13]=g;
 palette.forEach((p,j)=>{inks[21+j]=p[2]+'23';inks[31+j]=p[2]});
 let chosen=-1,current=-1;data=[];txt=[];
 const size=w<475?12:w<710?13:14,cap=Math.min(7,Math.max(0,Math.floor((h/rows-size*2.76)/(size*1.52)))),compact=w<480||cap===0;
 cells.forEach((b,i)=>{
 const k=b.dataset.k;if(sel===k)chosen=i;if(b.classList.contains('current'))current=i;
 data[i]=+( !b.disabled&&!b.classList.contains('out'));data[100+i]=+b.classList.contains('weekend');data[400+i]=Math.floor(i/7);txt[i]=Number(k.slice(-2)).toString();
 const d=!b.disabled&&db.days[k];if(!d)return;
 const events=[...d.tasks,...d.notes,...(d.ink?.length?[{color:3,text:'Drawing'}]:[])];
 events.slice(0,compact?3:cap).forEach((item,j)=>{
 const key=500+i*8+j;data[key]=item.color+1;txt[key]=(item.done?'✓ ':'')+item.text.trim().slice(0,96)||'Note';
 if(!compact&&j===cap-1&&events.length>cap)txt[key]='+'+(events.length-cap+1)+' more'
 })
 });
 mod.month(w+1,h+1,rows,chosen,current,size,compact?0:cap);
 if(compact)cells.forEach((_,i)=>{for(let j=0;j<3;j++){let z=data[500+i*8+j];if(z)env.disc((i%7)*(w+1)/7+10+8*j,(i/7|0)*(h+1)/rows+Math.min(h/rows-6,38),2.55,30+z)}});
 grid.classList.add('rendered')
 }
 return {month,sky,curve,path}
})();
let pendingPaint;
function schedulePaint(){if(!engine||pendingPaint)return;pendingPaint=requestAnimationFrame(()=>{pendingPaint=0;if(!full)engine.month()})}

