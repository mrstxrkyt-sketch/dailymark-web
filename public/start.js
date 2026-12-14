'use strict';
const by=id=>document.getElementById(id),motion=matchMedia('(prefers-reduced-motion: reduce)');
const object=by('object'),stage=by('stage'),face=by('face'), paper=face.querySelector('.paper');
const lift='cubic-bezier(.2,.8,.2,1)';
const monthFormat=new Intl.DateTimeFormat('en',{month:'long'}),dayFormat=new Intl.DateTimeFormat('en',{weekday:'long'});
const departing=document.createElement('span');
departing.className='paper';departing.hidden=true;departing.setAttribute('aria-hidden','true');
departing.append(document.createElement('strong'),document.createElement('span'));face.append(departing);
let outgoing;
let d=new Date(),drag=null,suppress=false,turn=null;
function showDay(){
 by('month').textContent=monthFormat.format(d);by('number').textContent=d.getDate();by('weekday').textContent=dayFormat.format(d);
 by('announce').textContent=d.toDateString();face.setAttribute('aria-label',d.toDateString()+'. Flip to next day');
}
function flip(n){
 const prev=d.toDateString();
 if(!n)d=new Date();else d.setDate(d.getDate()+n);
 if(prev===d.toDateString())return;
 turn?.cancel();outgoing?.cancel();departing.hidden=true;
 if(!motion.matches){
  departing.firstElementChild.textContent=by('number').textContent;
  departing.lastElementChild.textContent=by('weekday').textContent;
  departing.hidden=false;
  outgoing=departing.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY('+(n<0?12:-12)+'%) scale(.96)'}],{duration:135,easing:'ease-out'});
  outgoing.onfinish=()=>departing.hidden=true;
 }
 showDay();
 if(motion.matches)return;
 const sign=n<0?-1:1;
 turn=paper.animate([{opacity:0,transform:'perspective(700px) rotateX('+(-sign*38)+'deg) translateY('+(sign*8)+'%)'},{opacity:1,transform:'perspective(700px) rotateX(0deg) translateY(0%)'}],{duration:365,easing:lift});
}
showDay();
by('next').onclick=()=>flip(1);by('prev').onclick=()=>flip(-1);by('reset').onclick=()=>flip(0);
face.onclick=e=>{if(!suppress||e.detail===0)flip(1);suppress=false};
// Integrate against real elapsed time. Sleep at rest and write only composited transforms.
let x=0,y=0,tx=0,ty=0,frame=0,last=0,rect;
const task=document.querySelector('.task'),notice=document.querySelector('.notice');
function step(now){
 const f=1-Math.exp(-Math.min(50,Math.max(1,now-last))/(drag?48:98));last=now;
 x+=(tx-x)*f;y+=(ty-y)*f;
 const idle=Math.abs(tx-x)+Math.abs(ty-y)<.001;
 if(idle){x=tx;y=ty}
 const center=idle&&!x&&!y;
 object.style.transform=center?'':'rotateX('+(7-9*y)+'deg) rotateY('+(-16+16*x)+'deg) rotateZ('+(6+2*x)+'deg)';
 task.style.transform=center?'':'translate3d('+(-x*8)+'px,'+(-y*7)+'px,0)';
 notice.style.transform=center?'':'translate3d('+(x*12)+'px,'+(y*9)+'px,0)';
 frame=idle?0:requestAnimationFrame(step);
}
function aim(a,b){
 if(motion.matches)return;
 tx=Math.min(1.45,Math.max(-1.45,a));ty=Math.min(1.2,Math.max(-1.2,b));
 if(!frame){last=performance.now()-8;frame=requestAnimationFrame(step)}
}
function reset(){
 cancelAnimationFrame(frame);x=y=tx=ty=frame=0;drag=rect=null;
 for(const el of [object,task,notice])el.style.transform='';
 turn?.cancel();outgoing?.cancel();departing.hidden=true;
}
motion.addEventListener('change',reset);
window.addEventListener('blur',reset);
window.addEventListener('resize',()=>rect=null);
window.addEventListener('scroll',()=>{if(rect&&!drag){rect=null;aim(0,0)}},{passive:true});
face.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 suppress=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId,a:x,b:y};face.setPointerCapture(e.pointerId);
};
stage.onpointermove=e=>{
 if(drag?.id===e.pointerId){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)>7)suppress=true;
  aim(drag.a+dx/120,drag.b+dy/100);
 }else if(!drag&&e.pointerType==='mouse'&&!motion.matches){
  rect??=stage.getBoundingClientRect();
  aim((e.clientX-rect.left)*2/rect.width-1,(e.clientY-rect.top)*2/rect.height-1);
 }
};
stage.onpointerleave=()=>{if(!drag){rect=null;aim(0,0)}};
face.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x;
 if(Math.abs(dx)>55){suppress=true;flip(dx<0?1:-1)}
 drag=null;aim(0,0);
};
face.onpointercancel=()=>{drag=null;aim(0,0)};
stage.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();flip(e.key==='ArrowRight'?1:-1)}};
const header=document.querySelector('header');
function menu(open){header.classList.toggle('expanded',open);by('menu').setAttribute('aria-expanded',open)}
by('menu').onclick=()=>menu(!header.classList.contains('expanded'));
document.addEventListener('click',e=>{if(!by('menu').contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const cards={month:['calendar.png','Double-click or double-tap a date to open its schedule and drawing board.'],list:['steps.png','Add a step to any task. Fold a list to see the bigger picture.'],alarm:['reminder.png','Choose an exact date and time, or set a reminder before a task.']};
let revision=0;
const options=Array.from(document.querySelectorAll('[data-show]')),preview=by('product');
options.forEach((button,i)=>button.onclick=async()=>{
 if(button.getAttribute('aria-pressed')==='true')return;
 const request=++revision;
 options.forEach(el=>el.setAttribute('aria-pressed',el===button));
 button.parentElement.style.setProperty('--x',i*100+'%');
 const [src,text]=cards[button.dataset.show],img=new Image();
 img.src=src;
 try{await img.decode()}catch{}
 if(request!==revision)return;
 by('caption').textContent=text;preview.src=src;preview.alt=text;
 preview.getAnimations().forEach(a=>a.cancel());
 if(!motion.matches)preview.animate([{opacity:.45,transform:'translate3d(0,10px,0)'},{opacity:1,transform:'none'}],{duration:315,easing:lift});
});


if('IntersectionObserver' in window&&!motion.matches){
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   observer.unobserve(target);
   if(!motion.matches)target.animate([{opacity:.32,transform:'translate3d(0,18px,0)'},{opacity:1,transform:'none'}],{duration:510,easing:lift})
  }
 },{rootMargin:'0px 0px -14px'});
 for(const el of document.querySelectorAll('.showcase h2,.panel,.platform,#faq h2'))observer.observe(el);
}
const gate=by('gate'),form=by('access'),err=by('error'),params=new URLSearchParams(location.search);
let mode='new',busy=false;
function dialog(m){
 mode=m;by('headline').textContent={new:'Get started',login:'Welcome back',reset:'Reset password',update:'New password'}[m];
 by('sub').textContent={new:'Sync your calendar across devices.',login:'Sign in to open your calendar.',reset:'We’ll email you a link to continue.',update:'Choose a new password for your account.'}[m];
 by('submit').textContent={new:'Create account',login:'Sign in',reset:'Send reset link',update:'Save password'}[m];
 by('toggle').textContent=m==='login'?'Create an account':'Back to sign in';
 by('toggle').hidden=m==='update';by('google').hidden=['reset','update'].includes(m);by('forgot').hidden=m!=='login';
 by('email').parentElement.hidden=by('email').disabled=m==='update';by('secret').parentElement.hidden=by('secret').disabled=m==='reset';
 by('secret').autocomplete=m==='login'?'current-password':'new-password';by('secret').value='';err.textContent='';
 if(!gate.open)gate.showModal();else if(!motion.matches)form.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:245,easing:lift});
}
const base=new URL('index.html',location.href).href;
async function run(fn){
 if(busy)return;busy=true;err.textContent='Connecting…';
 for(const b of gate.querySelectorAll('button:not(#exit):not(#guest)'))b.disabled=true;
 try{const c=await dmConnect();await fn(c)}
 catch(e){err.textContent=e.message||'Please retry.'}
 finally{busy=false;for(const b of gate.querySelectorAll('button'))b.disabled=false}
}
function openCalendar(){location.assign('app.html')}
document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>dialog('new'));
document.querySelectorAll('[data-login]').forEach(b=>b.onclick=()=>dialog('login'));
function closeGate(){
 if(motion.matches){gate.close();return}
 if(gate.closing)return;gate.closing=true;
 gate.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(9px) scale(.975)'}],{duration:155,easing:'ease-in'}).finished.then(()=>{gate.closing=false;gate.close()});
}
gate.oncancel=e=>{e.preventDefault();closeGate()};
gate.onclick=e=>{if(e.target!==gate)return;const r=gate.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeGate()};
by('exit').onclick=closeGate;by('toggle').onclick=()=>dialog(mode==='login'?'new':'login');by('forgot').onclick=()=>dialog('reset');
by('guest').onclick=()=>location.assign('app.html?guest=1');
gate.onclose=()=>{form.reset();err.textContent=''};
by('google').onclick=()=>run(async({auth})=>{const {error}=await auth.signInWithOAuth({provider:'google',options:{redirectTo:base}});if(error)throw error});
form.onsubmit=e=>{
 e.preventDefault();const email=by('email').value.trim(),password=by('secret').value,m=mode;
 run(async({auth})=>{
 const out=await(m==='new'?auth.signUp({email,password,options:{emailRedirectTo:base}}):m==='login'?auth.signInWithPassword({email,password}):m==='reset'?auth.resetPasswordForEmail(email,{redirectTo:base+'?reset=1'}):auth.updateUser({password}));
 if(out.error)throw out.error;
 if(m==='reset'||m==='new'&&!out.data.session){err.textContent='Check your email and open the link in this browser.';by('secret').value='';return}
 openCalendar()
 })
};
if(params.has('code')){
 dialog('login');run(async({auth})=>{
 const {error}=await auth.exchangeCodeForSession(params.get('code'));history.replaceState({},'',base);
 if(error)throw error;
 if(params.get('reset')==='1')dialog('update');else location.replace('app.html')
 })
}else if(params.has('error')||location.hash.includes('error=')){dialog('login');err.textContent='Sign-in could not finish. Please try again.'}
else if(params.has('signin'))dialog('login');
else if(window.dmApi)dmConnect().then(c=>c.session()).then(s=>{if(s)for(const b of document.querySelectorAll('[data-login],[data-start]')){b.textContent='Open calendar';b.onclick=openCalendar}}).catch(()=>{});

