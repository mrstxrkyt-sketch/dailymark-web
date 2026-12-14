'use strict';
const by=id=>document.getElementById(id),motion=matchMedia('(prefers-reduced-motion: reduce)');
const object=by('object'),stage=by('stage'),face=by('face');
let d=new Date(),drag=null,suppress=false,turn=null,queued=0;
by('stack').innerHTML=Array.from({length:22},(_,i)=>'<span class="leaf" style="--i:'+i+'"></span>').join('');
document.querySelector('.loops').innerHTML=Array.from({length:7},(_,i)=>'<div class="ring"><svg viewBox="0 0 42 110"><defs><linearGradient id="metal'+i+'" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#47372f"/><stop offset=".12" stop-color="#c2b7ab"/><stop offset=".24" stop-color="#fff"/><stop offset=".48" stop-color="#9e9387"/><stop offset=".73" stop-color="#55483e"/><stop offset="1" stop-color="#f1e4d8"/></linearGradient></defs><path d="M34 61V32C34 3 8 4 8 30V102" stroke="#6b4f3b" stroke-width="15" stroke-linecap="round" fill="none"/><path d="M34 61V32C34 3 8 4 8 30V102" stroke="url(#metal'+i+')" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M5 94V30Q5 9 22 13" stroke="#fff" stroke-opacity=".74" stroke-linecap="round" stroke-width="3" fill="none"/></svg></div>').join('');
function showDay(){
 by('month').textContent=d.toLocaleString('en',{month:'long'});by('year').textContent=d.getFullYear();
 by('number').textContent=d.getDate();by('weekday').textContent=d.toLocaleString('en',{weekday:'long'});by('announce').textContent=d.toDateString()
}
function flip(n){
 if(turn){turn.getAnimations().forEach(a=>a.cancel());turn.remove();turn=null}
 const old=face.cloneNode(true);old.querySelector('#weekday').className='weekday';old.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));old.removeAttribute('id');old.inert=true;old.setAttribute('aria-hidden','true');
 if(n===0)d=new Date();else d.setDate(d.getDate()+n);showDay();
 if(motion.matches)return;
 const page=old;
 page.style.pointerEvents='none';face.after(page);turn=page;
 const a=page.animate([{transform:'translateZ(.092em) rotateX(0deg)'},{transform:'translateZ(.11em) rotateX('+(n<0?-18:55)+'deg) translateY('+(n<0?'17%':'0%')+')',opacity:1,offset:.6},{transform:'translateZ(.13em) rotateX('+(n<0?-34:104)+'deg) translateY('+(n<0?'65%':'0%')+')',opacity:0}],{duration:415,easing:'cubic-bezier(.2,.72,.21,1)'});
 a.onfinish=()=>{page.remove();if(turn===page)turn=null};
}
showDay();
function turnDay(n){flip(n)}
by('next').onclick=()=>turnDay(1);by('prev').onclick=()=>turnDay(-1);by('reset').onclick=()=>turnDay(0);
face.onclick=e=>{if(!suppress||e.detail===0)turnDay(1);suppress=false};
function tilt(x,y){
 if(motion.matches)return;
 cancelAnimationFrame(queued);queued=requestAnimationFrame(()=>{
  object.style.setProperty('--rx',(-7-y*16)+'deg');object.style.setProperty('--ry',(-16+x*27)+'deg');object.style.setProperty('--rz',(4+x*3)+'deg')
 })
}
function rest(){cancelAnimationFrame(queued);object.classList.remove('drag');for(let v of ['--rx','--ry','--rz'])object.style.removeProperty(v)}
object.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};suppress=false;face.setPointerCapture(e.pointerId);object.classList.add('drag')};
stage.onpointermove=e=>{
 if(drag&&drag.id===e.pointerId){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>7)suppress=true;tilt(Math.max(-1.55,Math.min(1.55,dx/120)),Math.max(-1.4,Math.min(1.4,dy/110)))}
 else if(e.pointerType==='mouse'){const r=stage.getBoundingClientRect();tilt((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)}
};
stage.onpointerleave=()=>{if(!drag)rest()};
object.onpointerup=e=>{if(!drag)return;let dx=e.clientX-drag.x;if(Math.abs(dx)>60)turnDay(dx<0?1:-1);drag=null;rest()};
object.onpointercancel=()=>{drag=null;rest()};
stage.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();turnDay(e.key==='ArrowRight'?1:-1)}};
const cards={month:['calendar.png','Double-click or double-tap a date to open its schedule and drawing board.'],list:['steps.png','Add a step to any task. Fold a list to see the bigger picture.'],alarm:['reminder.png','Choose an exact date and time, or set a reminder before a task.']};
for(const b of document.querySelectorAll('[data-show]'))b.onclick=()=>{
 for(const el of document.querySelectorAll('[data-show]'))el.setAttribute('aria-pressed',el===b);
 const [src,text]=cards[b.dataset.show];by('caption').textContent=text;by('product').src=src;by('product').alt=text;
 if(!motion.matches)by('product').animate([{opacity:.35,transform:'translateY(16px) rotateX(-7deg)'},{opacity:1,transform:'none'}],{duration:390,easing:'ease-out'})
};
const preview=by('product'),box=preview.parentElement;
box.onpointermove=e=>{
 if(e.pointerType!=='mouse'||motion.matches)return;
 const rect=box.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5;
 preview.style.transform='rotateY('+(x*7)+'deg) rotateX('+(-y*4)+'deg) translateZ(7px)'
};
box.onpointerleave=()=>preview.style.transform='';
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
 if(!gate.open)gate.showModal();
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
by('exit').onclick=()=>gate.close();by('toggle').onclick=()=>dialog(mode==='login'?'new':'login');by('forgot').onclick=()=>dialog('reset');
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

