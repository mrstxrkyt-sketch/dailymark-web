(()=>{
 const origin=window.dmApi;
 let pending;
 async function connect(){
  if(!origin)throw Error('Online accounts need the hosted website. Continue as guest on this copy.');
  let cfg;const cache='dm.config.'+origin;
  try{cfg=JSON.parse(localStorage.getItem(cache))}catch{}
  if(!cfg){
   const r=await fetch(origin+'/config',{signal:AbortSignal.timeout(95000)});
   if(!r.ok)throw Error('Account service unavailable. Try again.');
   cfg=await r.json();localStorage.setItem(cache,JSON.stringify(cfg))
  }
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url)||!cfg.key.startsWith('sb_publishable_'))throw Error('Check the account settings.');
  if(!window.dmAuth)await new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src='vendor.js';s.onload=resolve;s.onerror=()=>reject(Error('Sign-in failed to load. Try again online.'));document.head.append(s)
  });
  const client=window.dmAuth(cfg.url,cfg.key,{auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}});
  const session=async()=>{const {data,error}=await client.auth.getSession();if(error)throw error;return data.session};
  async function api(path,method='GET',body,owner){
   const s=await session();if(!s||s.user.id!==owner)throw Error('Sign in to this account again.');
   const headers={Authorization:'Bearer '+s.access_token};
   if(body)headers['Content-Type']='application/json';
   const r=await fetch(origin+path,{method,headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(100000),keepalive:!!body&&JSON.stringify(body).length<16000});
   const data=await r.json();if(!r.ok)throw Object.assign(Error(data.error||'Sync needs attention.'),{status:r.status});return data
  }
  return {auth:client.auth,session,api,cfg}
 }
 window.dmConnect=()=>pending??=connect().catch(e=>{pending=null;throw e});
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
