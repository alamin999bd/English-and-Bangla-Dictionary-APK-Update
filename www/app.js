(()=>{
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const A=window.Android||null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('ebd_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('ebd_'+k,JSON.stringify(v))}catch(e){}}};
const isBn=s=>/[ঀ-৿]/.test(s);
const POSN={n:'noun · বিশেষ্য',v:'verb · ক্রিয়া',a:'adjective · বিশেষণ',s:'adjective · বিশেষণ',r:'adverb · ক্রিয়া-বিশেষণ',pron:'pronoun · সর্বনাম',prep:'preposition · অব্যয়',conj:'conjunction · সংযোজক',art:'article',aux:'auxiliary verb',modal:'modal verb',det:'determiner',interj:'interjection · আবেগসূচক',num:'numeral · সংখ্যা',phr:'phrase'};
let ST=Object.assign({theme:'indigo',fs:16,rate:0.9,pitch:1,accent:'en-US',auto:false,wn:true},LS.get('st',{}));
const saveST=()=>LS.set('st',ST);
function applyST(){document.documentElement.dataset.theme=ST.theme;document.documentElement.style.setProperty('--fs',ST.fs+'px');document.querySelector('meta[name=theme-color]')}
applyST();
let BM=LS.get('bm',[]),HI=LS.get('hi',[]),UD=LS.get('ud',{});
let ONLINE_CACHE=LS.get('online_cache',{});
// Decrypted API key is kept only in memory for the current app session after one PIN verification.
let GEMINI_SESSION_KEY=null;
const saveBM=()=>LS.set('bm',BM),saveHI=()=>LS.set('hi',HI),saveUD=()=>LS.set('ud',UD);
const saveOnlineCache=()=>LS.set('online_cache',ONLINE_CACHE);
const cacheKey=q=>String(q||'').normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim();
function cachedOnline(q){return ONLINE_CACHE[cacheKey(q)]||null}
function storeOnline(q,d){
 const k=cacheKey(q);ONLINE_CACHE[k]=d;
 if(d.english_word)ONLINE_CACHE[cacheKey(d.english_word)]=d;
 const keys=Object.keys(ONLINE_CACHE);while(keys.length>500)delete ONLINE_CACHE[keys.shift()];
 if(d.english_word){UD[d.english_word.toLowerCase()]={n:(d.bangla_meanings||[]).slice(0,8),b:d.bangla_pronunciation||''};saveUD()}
 saveOnlineCache();
}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2200)}

/* ---------- network status ---------- */
let networkOnline=false,networkTimer=null;
function setNetworkStatus(online){
 networkOnline=!!online;
 const el=$('#netStatus'),spx=$('#splashNet');
 if(el){el.textContent=online?'Online':'Offline';el.classList.toggle('online',online);el.classList.toggle('offline',!online)}
 if(spx)spx.textContent=online?'Online • অনলাইন':'Offline • অফলাইন';
}
async function checkNetwork(){
 if(!navigator.onLine){setNetworkStatus(false);return}
 const controller=window.AbortController?new AbortController():null;
 const timer=controller?setTimeout(()=>controller.abort(),6500):null;
 try{
  await fetch('https://clients3.google.com/generate_204',{method:'GET',mode:'no-cors',cache:'no-store',signal:controller?controller.signal:undefined});
  setNetworkStatus(true);
 }catch(e){setNetworkStatus(false)}finally{if(timer)clearTimeout(timer)}
}
window.addEventListener('online',checkNetwork);window.addEventListener('offline',()=>setNetworkStatus(false));
checkNetwork();networkTimer=setInterval(checkNetwork,25000);

/* ---------- Gemini API secure settings ---------- */
function apiState(){
 try{return A&&A.getApiSecurityState?JSON.parse(A.getApiSecurityState()):null}catch(e){return null}
}
async function pasteApiKey(targetId){
 const field=$(targetId);if(!field)return;
 let value='';
 try{if(A&&A.getClipboardText)value=A.getClipboardText()||''}catch(e){}
 if(!value&&navigator.clipboard&&navigator.clipboard.readText){try{value=await navigator.clipboard.readText()}catch(e){}}
 if(!value){field.focus();return toast('Clipboard থেকে Key পাওয়া যায়নি। ইনপুটে চেপে ধরে Paste করুন।')}
 field.value=String(value).trim();toast('Clipboard থেকে API Key বসানো হয়েছে');
}
function apiPinReady(){const s=apiState();return !!(s&&s.hasPin&&s.hasKey)}
function apiSecurityPage(){
 const s=apiState();
 if(!A||!A.getApiSecurityState){modal('<h2>Gemini AI Security</h2><p class="mut">নিরাপদ Key Storage শুধু Android APK-তে কাজ করে।</p><button class="btn" data-close="1">Close</button>');return}
 if(!s||!s.hasPin){
  modal(`<h2>Gemini AI Security</h2><p class="mut">একটি ৬ সংখ্যার PIN তৈরি করুন। API Key পরে যোগ করা যাবে।</p><label>নতুন ৬ সংখ্যার PIN</label><input class="f" id="pinNew" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><label>PIN নিশ্চিত করুন</label><input class="f" id="pinConfirm" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><button class="btn" id="createPinSave" style="width:100%;margin-top:10px">Save 6-Digit PIN</button><button class="btn g" data-close="1" style="width:100%;margin-top:6px">Cancel</button>`);
  $('#createPinSave').onclick=()=>{
   const p=$('#pinNew').value.trim(),c=$('#pinConfirm').value.trim();
   if(!/^\d{6}$/.test(p))return toast('৬ সংখ্যার PIN দিন');
   if(p!==c)return toast('দুইটি PIN মেলেনি');
   try{if(!A.createApiPin(p))return toast('PIN তৈরি করা যায়নি');$('#modal').hidden=true;toast('৬ সংখ্যার PIN নিরাপদে সংরক্ষিত হয়েছে');PAGES.settings()}catch(e){toast('Secure storage error')}
  };
  return;
 }
 modal(`<h2>Gemini AI Security</h2><p class="mut">নিরাপত্তা সেটিংস খুলতে ৬ সংখ্যার PIN দিন।</p><label>৬ সংখ্যার PIN</label><input class="f" id="pinUnlock" type="password" inputmode="numeric" maxlength="6"><button class="btn" id="pinUnlockBtn" style="width:100%;margin-top:10px">Unlock Security</button><button class="btn g" data-close="1" style="width:100%;margin-top:6px">Cancel</button>`);
 $('#pinUnlockBtn').onclick=()=>{
  const p=$('#pinUnlock').value.trim();
  if(!/^\d{6}$/.test(p)||!A.verifyApiPin(p))return toast('ভুল PIN');
  apiManageModal(p);
 };
}
function confirmSecurityPin(label,action){
 modal(`<h2>Security Verification</h2><p class="mut">${esc(label)} চালু করতে আবার ৬ সংখ্যার PIN দিন।</p><label>৬ সংখ্যার PIN</label><input class="f" id="actionPin" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><button class="btn" id="actionPinConfirm" style="width:100%;margin-top:10px">Verify PIN</button><button class="btn g" data-close="1" style="width:100%;margin-top:6px">Cancel</button>`);
 $('#actionPinConfirm').onclick=()=>{
  const p=$('#actionPin').value.trim();
  if(!/^\d{6}$/.test(p)||!A.verifyApiPin(p))return toast('ভুল PIN');
  action(p);
 };
}
function apiManageModal(pin){
 const s=apiState()||{};
 modal(`<h2>Gemini AI Security</h2><p class="mut">আপনার Gemini API Key Android Keystore দিয়ে encrypt করা থাকে এবং APK-তে রাখা হয় না। PIN শুধু Key দেখা/পরিবর্তনের জন্য; সার্চের সময় সংরক্ষিত Key অ্যাপ নিজে ব্যবহার করবে, তাই সার্চে PIN লাগবে না।</p><div class="security-status"><div>PIN protection: <b>${s.hasPin?'enabled':'disabled'}</b></div><div>Gemini API key: <b>${s.hasKey?'saved (hidden)':'not set'}</b></div></div><button class="btn" id="gemKeyUpdateOpen" style="width:100%;margin:12px 0 8px">Update API Key</button><button class="btn outline" id="gemKeyView" style="width:100%">View API Key</button><button class="btn outline" id="pinChangeOpen" style="width:100%">Change PIN</button><button class="btn outline" id="pinResetOpen" style="width:100%">Reset PIN &amp; Key</button>${s.hasKey?'<button class="btn outline" id="gemKeyRemove" style="width:100%">Remove API Key</button>':''}<button class="btn g" data-close="1" style="width:100%;margin-top:8px">Close</button>`);
 $('#gemKeyUpdateOpen').onclick=()=>confirmSecurityPin('Update API Key',p=>updateApiKeyModal(p));
 $('#gemKeyView').onclick=()=>confirmSecurityPin('View API Key',p=>viewApiKeyModal(p));
 $('#pinChangeOpen').onclick=()=>confirmSecurityPin('Change PIN',p=>changeApiPinModal(p));
 $('#pinResetOpen').onclick=()=>confirmSecurityPin('Reset PIN & Key',p=>resetApiPinModal(p));
 const rm=$('#gemKeyRemove');if(rm)rm.onclick=()=>confirmSecurityPin('Remove API Key',p=>{if(confirm('Gemini API Key মুছে ফেলবেন?')){if(A.removeGeminiApiKey(p)){GEMINI_SESSION_KEY=null;$('#modal').hidden=true;toast('API Key মুছে ফেলা হয়েছে');PAGES.settings()}else toast('Key মুছে ফেলা যায়নি')}});
}
function updateApiKeyModal(pin){
 modal(`<h2>Update Gemini API Key</h2><p class="mut">নতুন Key দিলে আগের Key প্রতিস্থাপিত হবে।</p><input class="f" id="gemKeyUpdate" type="password" autocomplete="off" placeholder="Paste API Key"><button class="btn outline" id="gemKeyPaste" style="width:100%">Paste from Clipboard</button><button class="btn" id="gemKeySave" style="width:100%;margin-top:8px">Save API Key</button><button class="btn g" data-close="1" style="width:100%;margin-top:6px">Cancel</button>`);
 $('#gemKeyPaste').onclick=()=>pasteApiKey('#gemKeyUpdate');
 $('#gemKeySave').onclick=()=>{const k=$('#gemKeyUpdate').value.trim();if(!k)return toast('নতুন API Key দিন');if(!A.setGeminiApiKey(pin,k))return toast('Key সংরক্ষণ হয়নি');GEMINI_SESSION_KEY=null;$('#modal').hidden=true;toast('API Key নিরাপদে সংরক্ষণ হয়েছে');PAGES.settings()};
}
function changeApiPinModal(oldPin){
 modal(`<h2>Change PIN</h2><p class="mut">বর্তমান PIN যাচাই হয়েছে। এখন নতুন ৬ সংখ্যার PIN দিন।</p><label>নতুন ৬ সংখ্যার PIN</label><input class="f" id="pinNext" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><label>PIN নিশ্চিত করুন</label><input class="f" id="pinNext2" type="password" inputmode="numeric" maxlength="6" autocomplete="off"><button class="btn" id="pinChangeSave" style="width:100%;margin-top:8px">Update PIN</button><button class="btn g" data-close="1" style="width:100%;margin-top:6px">Cancel</button>`);
 $('#pinChangeSave').onclick=()=>{const p=$('#pinNext').value.trim(),c=$('#pinNext2').value.trim();if(!/^\d{6}$/.test(p))return toast('৬ সংখ্যার PIN দিন');if(p!==c)return toast('দুইটি PIN মেলেনি');if(!A.changeApiPin(oldPin,p))return toast('PIN পরিবর্তন করা যায়নি');GEMINI_SESSION_KEY=null;$('#modal').hidden=true;toast('PIN পরিবর্তন হয়েছে');PAGES.settings()};
}
function resetApiPinModal(currentPin){
 modal(`<h2>Reset PIN &amp; Key</h2><p class="warn">আপনার বর্তমান PIN যাচাই হয়েছে। নিশ্চিত করলে বর্তমান PIN ও সংরক্ষিত Gemini API Key মুছে যাবে। এরপর নতুন ৬ সংখ্যার PIN তৈরি করতে হবে।</p><button class="btn" id="resetPinSave" style="width:100%;margin-top:8px">Reset PIN &amp; Key</button><button class="btn g" data-close="1" style="width:100%;margin-top:6px">Cancel</button>`);
 $('#resetPinSave').onclick=()=>{if(!confirm('PIN এবং Gemini API Key দুটোই মুছে যাবে। চালিয়ে যাবেন?'))return;if(!A.resetApiSecurity(currentPin))return toast('PIN যাচাই বা Reset করা যায়নি');GEMINI_SESSION_KEY=null;toast('PIN ও API Key মুছে গেছে। নতুন PIN তৈরি করুন।');apiSecurityPage()};
}
function viewApiKeyModal(pin){
 const key=A.getGeminiApiKey(pin);if(!key)return toast('API Key পাওয়া যায়নি');
 modal(`<h2>View Gemini API Key</h2><input class="f" id="revealedApiKey" type="text" readonly autocomplete="off"><p class="mut small">নিরাপত্তার জন্য ১৫ সেকেন্ড পর Key আড়াল করা হবে।</p><button class="btn outline" id="hideRevealedKey" style="width:100%">Hide Key</button>`);
 $('#revealedApiKey').value=key;const clear=()=>{const el=$('#revealedApiKey');if(el){el.value='';$('#modal').hidden=true}};$('#hideRevealedKey').onclick=clear;setTimeout(clear,15000);
}
function renderGeminiResult(q,d){
 const en=d.english_word||q,bn=(d.bangla_meanings||[]);
 const tag=d.source==='MyMemory'?'MyMemory · মেশিন অনুবাদ':'Gemini AI · AI-তৈরি';
 let h=`<div class="card"><div class="row"><h2 class="word">${esc(en)}</h2>${sp(en)}<span class="badge w">${tag}</span></div><div class="row" style="margin:6px 0">${d.ipa?`<span class="ipa">/${esc(d.ipa)}/</span>`:''}${d.bangla_pronunciation?`<span class="chip">${esc(d.bangla_pronunciation)}</span>`:''}</div><h3>বাংলা অর্থ</h3>${bn.map(x=>`<div class="mean">• ${esc(x)}</div>`).join('')||'<div class="mut">এই উৎসে বাংলা অর্থ পাওয়া যায়নি।</div>'}<h3>English meaning</h3>${(d.english_meanings||[]).map(x=>`<div class="mean">• ${esc(x)}</div>`).join('')||'<div class="mut">এই উৎসে English definition পাওয়া যায়নি।</div>'}${d.note?`<p class="mut small">${esc(d.note)}</p>`:''}${d.source==='Gemini'&&d.confidence==='low'?'<p class="warn small">এই ফলের নির্ভরযোগ্যতা কম—ব্যবহারের আগে যাচাই করুন।</p>':''}</div>`;
 if(d.examples&&d.examples.length)h+=`<div class="card"><h3>Examples · উদাহরণ</h3>${d.examples.slice(0,3).map(x=>`<div class="ex">${esc(x)}</div>`).join('')}</div>`;
 h+='<p class="mut small">AI বা মেশিন অনুবাদে ভুল থাকতে পারে। IPA/উচ্চারণ ফাঁকা থাকলে এই উৎসে নির্ভরযোগ্য উচ্চারণ পাওয়া যায়নি—অর্থ পাওয়া যায়নি, এমন নয়।</p>';
 show(en,h);curWord=en;
}
async function geminiLookup(q,key){
 const prompt=`Act as a careful professional English-Bangla dictionary editor. The exact user query is: ${JSON.stringify(q)}.
Rules:
- Detect whether the query is English or Bangla. Answer for the exact query; never silently change spelling or substitute a different word.
- For a single English word, give its correct standard Bangla meanings (include common senses, max 8), a reliable IPA pronunciation and Bangla-script pronunciation when known. Give concise English definitions too.
- For a Bangla word, give the most natural English equivalent(s), and explain the Bangla word briefly in English when useful.
- For a sentence or phrase, translate the whole expression naturally, not word-by-word. Put the natural translation in the relevant meaning array.
- For rare, archaic, technical, regional or ambiguous words, state uncertainty in note and use confidence=low or medium. Do not invent a definition, IPA, Bangla pronunciation or examples. Empty strings/arrays are correct when information is not reliable.
- Do not say a word does not exist merely because it is uncommon. Do not confuse a similar-looking word with the exact query.
Return only JSON matching the supplied schema.`;
 const schema={type:"OBJECT",properties:{
  english_word:{type:"STRING"},
  english_meanings:{type:"ARRAY",items:{type:"STRING"}},
  bangla_meanings:{type:"ARRAY",items:{type:"STRING"}},
  ipa:{type:"STRING"},
  bangla_pronunciation:{type:"STRING"},
  examples:{type:"ARRAY",items:{type:"STRING"}},
  confidence:{type:"STRING",enum:["high","medium","low"]},
  note:{type:"STRING"}
 },required:["english_word","english_meanings","bangla_meanings","ipa","bangla_pronunciation","examples","confidence","note"],propertyOrdering:["english_word","english_meanings","bangla_meanings","ipa","bangla_pronunciation","examples","confidence","note"]};
 const models=['gemini-3.8-flash','gemini-3.5-flash-lite'];
 let last=null;
 for(const model of models){
  for(let attempt=0;attempt<1;attempt++){
   const controller=window.AbortController?new AbortController():null;
   const timer=controller?setTimeout(()=>controller.abort(),20000):null;
   try{
    const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:controller?controller.signal:undefined,body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.15,maxOutputTokens:1600,responseMimeType:'application/json',responseSchema:schema,thinkingConfig:{thinkingLevel:'LOW'}}})});
    if(!response.ok){const er=await response.json().catch(()=>({}));const msg=er.error&&er.error.message||('HTTP '+response.status);const err=new Error(msg);err.status=response.status;throw err}
    const j=await response.json(),candidate=j.candidates&&j.candidates[0],txt=candidate&&candidate.content&&candidate.content.parts&&candidate.content.parts.map(x=>x.text||'').join('');
    if(!txt)throw new Error('Gemini কোনো ফল দেয়নি বা উত্তর অসম্পূর্ণ');
    const clean=txt.replace(/^\s*`{3}(?:json)?/i,'').replace(/`{3}\s*$/,'').trim(),d=JSON.parse(clean);
    if(typeof d.english_word!=='string'||!Array.isArray(d.bangla_meanings)||!Array.isArray(d.english_meanings))throw new Error('ফলাফলের ফরম্যাট সঠিক নয়');
    d.ipa=typeof d.ipa==='string'?d.ipa:'';d.bangla_pronunciation=typeof d.bangla_pronunciation==='string'?d.bangla_pronunciation:'';
    d.examples=Array.isArray(d.examples)?d.examples.filter(x=>typeof x==='string').slice(0,3):[];
    d.bangla_meanings=d.bangla_meanings.filter(x=>typeof x==='string'&&x.trim()).slice(0,8);
    d.english_meanings=d.english_meanings.filter(x=>typeof x==='string'&&x.trim()).slice(0,8);
    d.confidence=['high','medium','low'].includes(d.confidence)?d.confidence:'medium';d.note=typeof d.note==='string'?d.note:'';
    d.source='Gemini';return d;
   }catch(e){
    last=e;
    const transient=e.name==='AbortError'||e.status===408||e.status===429||e.status===500||e.status===502||e.status===503||e.status===504||/high demand|busy|overload|resource exhausted|temporarily unavailable|timeout|timed out/i.test(String(e.message||''));
    if(!transient)break;
    if(attempt===0)await new Promise(r=>setTimeout(r,500));
   }finally{if(timer)clearTimeout(timer)}
  }
 }
 throw last||new Error('Gemini এখন সাড়া দিচ্ছে না');
}
async function fetchMyMemory(q){
 const bn=isBn(q),u='https://api.mymemory.translated.net/get?q='+encodeURIComponent(q)+'&langpair='+(bn?'bn|en':'en|bn');
 const controller=window.AbortController?new AbortController():null,timer=controller?setTimeout(()=>controller.abort(),15000):null;
 let response;try{response=await fetch(u,{signal:controller?controller.signal:undefined})}finally{if(timer)clearTimeout(timer)}
 if(!response.ok)throw new Error('MyMemory HTTP '+response.status);
 const j=await response.json(),t=j.responseData&&j.responseData.translatedText;
 if(j.responseStatus&&Number(j.responseStatus)!==200)throw new Error('MyMemory translation rejected');
 if(!t||!String(t).trim())throw new Error('MyMemory কোনো অনুবাদ দেয়নি');
 const translated=String(t).trim();
 return bn?{english_word:translated,english_meanings:[translated],bangla_meanings:[q],ipa:'',bangla_pronunciation:'',examples:[],source:'MyMemory'}:{english_word:q,english_meanings:[],bangla_meanings:[translated],ipa:'',bangla_pronunciation:'',examples:[],source:'MyMemory'};
}
async function runGeminiSearch(q,key){
 $('#modal').hidden=true;show(q,'<div class="card mut">অনলাইনে খোঁজা হচ্ছে…</div>');
 try{
  const d=await geminiLookup(q,key);
  const useful=isBn(q)?!!(d.english_word&&d.english_word.trim()):d.bangla_meanings.length>0;
  if(!useful)throw new Error('Gemini নির্ভরযোগ্য অর্থ দিতে পারেনি');
  storeOnline(q,d);renderGeminiResult(q,d);
 }catch(e){
  const keyProblem=[400,401,403].includes(e.status),quotaProblem=e.status===429;
  try{
   const d=await fetchMyMemory(q);
   if(isBn(q)){if(!d.english_word||d.english_word===q)throw new Error('অনুবাদ মেলেনি')}
   else if(!d.bangla_meanings||!d.bangla_meanings.length)throw new Error('অনুবাদ মেলেনি');
   storeOnline(q,d);renderGeminiResult(q,d);
   toast(keyProblem?'Gemini API Key বা অনুমতিতে সমস্যা — বিকল্প অনুবাদ দেখানো হয়েছে':quotaProblem?'Gemini ব্যবহারের সীমা পূর্ণ — বিকল্প অনুবাদ দেখানো হয়েছে':'Gemini থেকে নিশ্চিত ফল পাওয়া যায়নি — বিকল্প অনুবাদ দেখানো হয়েছে');
  }catch(f){
   const reason=keyProblem?'Gemini API Key বা অনুমতি যাচাই করুন। Settings থেকে Key পুনরায় সংরক্ষণ করতে পারেন।':quotaProblem?'Gemini-এর ব্যবহারের সীমা সাময়িকভাবে পূর্ণ। কিছুক্ষণ পর চেষ্টা করুন।':'Gemini ও বিকল্প অনুবাদ—কোনোটিই এই মুহূর্তে নিশ্চিত অর্থ দিতে পারেনি।';
   show(q,`<div class="card"><h3>নির্ভরযোগ্য ফল পাওয়া যায়নি</h3><p class="warn">${reason} শব্দের বানানও যাচাই করুন।</p><button class="btn" data-ai-search="${esc(q)}">আবার Gemini দিয়ে খুঁজুন</button> <button class="btn g" data-online="${esc(q)}">বিকল্প অনুবাদ আবার চেষ্টা করুন</button></div>`);
  }
 }
}
async function askGemini(q){
 if(!networkOnline){show(q,'<div class="card"><h3>ইন্টারনেট সংযোগ নেই</h3><p class="mut">অনলাইন ফল পেতে ইন্টারনেট চালু করে আবার চেষ্টা করুন।</p></div>');return}
 const s=apiState();
 if(!s||!s.hasKey){show(q,'<div class="card"><h3>Gemini API Key সেট করা নেই</h3><p class="mut">Settings → Gemini AI Security থেকে API Key যোগ করুন। সার্চ করার সময় কোনো PIN বা পাসওয়ার্ড চাওয়া হবে না।</p></div>');return}
 if(!GEMINI_SESSION_KEY){
  try{GEMINI_SESSION_KEY=A&&A.getGeminiApiKeyForSearch?A.getGeminiApiKeyForSearch():null}catch(e){GEMINI_SESSION_KEY=null}
 }
 if(!GEMINI_SESSION_KEY){show(q,'<div class="card"><h3>API Key পড়া যাচ্ছে না</h3><p class="warn">Settings থেকে Gemini API Key পুনরায় সংরক্ষণ করুন। সার্চে PIN চাওয়া হবে না।</p></div>');return}
 return runGeminiSearch(q,GEMINI_SESSION_KEY);
}
/* ---------- data ---------- */
const cache={};
function J(n){return cache[n]||(cache[n]=fetch(n).then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>({k:[],e:{}})))}
const shEn=w=>{const c=w[0];return 'd_'+(c>='a'&&c<='z'?c:'0')+'.json'};
const shBn=w=>'b_'+w.codePointAt(0).toString(16)+'.json';
function lb(a,x){let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m]<x)l=m+1;else h=m}return l}
const normBn=s=>s.normalize('NFC').replace(/[‌‍]/g,'').replace(/য়/g,'য়').replace(/ড়/g,'ড়').replace(/ঢ়/g,'ঢ়').replace(/\s+/g,' ').trim();
async function getEn(w){w=w.toLowerCase();if(!w)return null;const s=await J(shEn(w));return s.e[w]||null}
async function hasEn(w){if(!w)return false;const s=await J(shEn(w));return w in s.e}
async function getBn(w){if(!w)return null;const s=await J(shBn(w));return s.e[w]||null}
const IRR={went:'go',gone:'go',was:'be',were:'be',been:'be',is:'be',are:'be',am:'be',had:'have',has:'have',did:'do',done:'do',does:'do',said:'say',made:'make',took:'take',taken:'take',came:'come',saw:'see',seen:'see',got:'get',gave:'give',given:'give',knew:'know',known:'know',thought:'think',told:'tell',found:'find',ate:'eat',eaten:'eat',wrote:'write',written:'write',ran:'run',began:'begin',begun:'begin',bought:'buy',brought:'bring',children:'child',men:'man',women:'woman',people:'person',feet:'foot',teeth:'tooth',better:'good',best:'good',worse:'bad',worst:'bad',left:'leave',felt:'feel',kept:'keep',met:'meet',sat:'sit',stood:'stand',spoke:'speak',spoken:'speak',read:'read',paid:'pay',sold:'sell',heard:'hear',lost:'lose',won:'win',drank:'drink',drunk:'drink',flew:'fly',grew:'grow',drew:'draw',sang:'sing',slept:'sleep',built:'build',taught:'teach',caught:'catch',chose:'choose',fell:'fall',rose:'rise',broke:'break',broken:'break',drove:'drive',driven:'drive',wore:'wear',worn:'wear'};
async function lemmas(w){const o=[];if(IRR[w])o.push(IRR[w]);const t=[];
 if(w.endsWith('ies'))t.push(w.slice(0,-3)+'y');if(w.endsWith('ves'))t.push(w.slice(0,-3)+'f',w.slice(0,-3)+'fe');
 if(w.endsWith('es'))t.push(w.slice(0,-2));if(w.endsWith('s'))t.push(w.slice(0,-1));
 if(w.endsWith('ied'))t.push(w.slice(0,-3)+'y');if(w.endsWith('ed')){t.push(w.slice(0,-2),w.slice(0,-1));if(/(.)\1ed$/.test(w))t.push(w.slice(0,-3))}
 if(w.endsWith('ing')){const b=w.slice(0,-3);t.push(b,b+'e');if(/(.)\1$/.test(b))t.push(b.slice(0,-1))}
 if(w.endsWith('ier')||w.endsWith('iest'))t.push(w.replace(/ier$|iest$/,'y'));
 if(w.endsWith('er'))t.push(w.slice(0,-2),w.slice(0,-1));if(w.endsWith('est'))t.push(w.slice(0,-3),w.slice(0,-2));
 if(w.endsWith('ly'))t.push(w.slice(0,-2));
 for(const x of t)if(x.length>1&&await hasEn(x))o.push(x);return[...new Set(o)]}
async function lookupEn(raw){let w=raw.toLowerCase().trim().replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi,'');if(!w)return null;
 const ud=UD[w];
 for(const v of [w,w.replace(/ /g,'_'),w.replace(/ /g,'-')]){const e=await getEn(v);if(e&&(e.n||e.s||e.i||e.o))return{key:v,e,ud}}
 if(ud)return{key:w,e:{w},ud};
 for(const l of await lemmas(w)){const e=await getEn(l);if(e)return{key:w,e:await getEn(w)||{w},lemma:l,le:e}}
 return null}

/* ---------- Bangla ---------- */
const BF={'আমি':'I','আমার':'my','আমাকে':'me','আমরা':'we','আমাদের':'our','আমাদেরকে':'us','তুমি':'you','তোমার':'your','তোমাকে':'you','তোমরা':'you (pl.)','তোমাদের':'your (pl.)','তুই':'you','আপনি':'you (formal)','আপনার':'your','আপনাকে':'you','আপনারা':'you (pl.)','সে':'he / she','তার':'his / her','তাকে':'him / her','তারা':'they','তাদের':'their','ওরা':'they','ওর':'his / her','ও':'he / she','এটা':'this','এটি':'this','এটাকে':'this','ওটা':'that','সেটা':'that','এই':'this','ওই':'that','সেই':'that','এখানে':'here','সেখানে':'there','ওখানে':'there','কি':'what','কী':'what','কেন':'why','কোথায়':'where','কখন':'when','কে':'who','কাকে':'whom','কার':'whose','কিভাবে':'how','কীভাবে':'how','কত':'how much / many','কোন':'which','কোনো':'any','না':'not / no','নাই':'is not','নেই':'is not','আছে':'is / has','আছি':'am','আছো':'are','আছেন':'is (formal)','হয়':'is / becomes','হয়েছে':'has been','হবে':'will be','এবং':'and','আর':'and','কিন্তু':'but','অথবা':'or','বা':'or','যদি':'if','তাহলে':'then','তবে':'then / but','কারণ':'because','তাই':'so','থেকে':'from','পর্যন্ত':'until','জন্য':'for','সাথে':'with','সঙ্গে':'with','মধ্যে':'in / among','উপর':'on','উপরে':'above','নিচে':'below','ভিতরে':'inside','বাইরে':'outside','পরে':'after','আগে':'before','এখন':'now','আজ':'today','কাল':'tomorrow / yesterday','খুব':'very','অনেক':'many / much','একটু':'a little','সব':'all','হ্যাঁ':'yes','জি':'yes (polite)','ধন্যবাদ':'thank you','দয়া':'kindly','অবশ্যই':'surely','একটি':'a / an','একটা':'a / an','এক':'one'};
const nk=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[normBn(k),normBn(v)]));
Object.assign(BF,nk(BF));
const SUF=['গুলোকে','গুলিকে','গুলোর','গুলির','গুলোতে','গুলো','গুলি','দেরকে','দের','টাকে','টার','টিকে','টির','টা','টি','খানা','খানি','েরা','রা','ের','কে','তে','য়','র','ে','ই','ও'];
const VSUF=['চ্ছিলাম','চ্ছিলেন','চ্ছিলে','চ্ছিল','চ্ছি','চ্ছেন','চ্ছে','চ্ছ','ছিলাম','ছিলেন','ছিলে','ছিল','ছি','ছেন','ছে','ছ','লাম','লেন','লে','ল','বেন','বে','ব','তাম','তেন','তে','তো','ুন','ো','ি','ে','েন'];
const VIRR={'যাচ্ছি':'যাওয়া','যাই':'যাওয়া','যায়':'যাওয়া','যাব':'যাওয়া','গেলাম':'যাওয়া','গেল':'যাওয়া','গিয়েছি':'যাওয়া','গিয়েছে':'যাওয়া','গিয়ে':'যাওয়া','যাবে':'যাওয়া','যাচ্ছে':'যাওয়া','যাও':'যাওয়া','এলাম':'আসা','এল':'আসা','এসেছি':'আসা','এসেছে':'আসা','এসে':'আসা','আসছি':'আসা','আসছে':'আসা','আসি':'আসা','আসব':'আসা','আসবে':'আসা','আসে':'আসা','দিলাম':'দেওয়া','দিল':'দেওয়া','দিয়েছি':'দেওয়া','দিয়ে':'দেওয়া','দিচ্ছি':'দেওয়া','দেই':'দেওয়া','দেয়':'দেওয়া','দেব':'দেওয়া','দাও':'দেওয়া','নিলাম':'নেওয়া','নিল':'নেওয়া','নিয়েছি':'নেওয়া','নিয়ে':'নেওয়া','নিচ্ছি':'নেওয়া','নেই':'নেওয়া','নেয়':'নেওয়া','নেব':'নেওয়া','খেলাম':'খাওয়া','খেল':'খাওয়া','খেয়েছি':'খাওয়া','খেয়ে':'খাওয়া','খাচ্ছি':'খাওয়া','খাই':'খাওয়া','খায়':'খাওয়া','খাব':'খাওয়া','খাও':'খাওয়া','পেলাম':'পাওয়া','পেল':'পাওয়া','পেয়েছি':'পাওয়া','পেয়ে':'পাওয়া','পাচ্ছি':'পাওয়া','পাই':'পাওয়া','পায়':'পাওয়া','পাব':'পাওয়া','হলাম':'হওয়া','হল':'হওয়া','হয়েছি':'হওয়া','হয়ে':'হওয়া','হচ্ছি':'হওয়া','হই':'হওয়া','হব':'হওয়া','হও':'হওয়া','করলাম':'করা','করল':'করা','করেছি':'করা','করে':'করা','করছি':'করা','করি':'করা','করব':'করা','করো':'করা','দেখলাম':'দেখা','দেখেছি':'দেখা','দেখছি':'দেখা','দেখি':'দেখা','দেখব':'দেখা','বললাম':'বলা','বলেছি':'বলা','বলছি':'বলা','বলি':'বলা','বলব':'বলা','বলে':'বলা','ছিলাম':'থাকা','ছিল':'থাকা','থাকি':'থাকা','থাকে':'থাকা','থাকব':'থাকা','শুনলাম':'শোনা','শুনেছি':'শোনা','শুনছি':'শোনা','শুনি':'শোনা','জানি':'জানা','জানে':'জানা','জানতাম':'জানা','চাই':'চাওয়া','চায়':'চাওয়া','চাইছি':'চাওয়া','চেয়েছি':'চাওয়া','পড়ি':'পড়া','পড়ছি':'পড়া','পড়েছি':'পড়া','লিখি':'লেখা','লিখছি':'লেখা','লিখেছি':'লেখা'};
Object.assign(VIRR,nk(VIRR));
async function bnCands(w){const c=[],add=x=>{x=normBn(x);if(x&&!c.includes(x))c.push(x)};add(w);if(VIRR[w])add(VIRR[w]);if(BF[w]&&0)add(w);
 for(const s of SUF)if(w.endsWith(s)&&w.length>s.length){add(w.slice(0,-s.length));add(w.slice(0,-s.length)+'া')}
 for(const s of VSUF)if(w.endsWith(s)&&w.length>s.length){const st=w.slice(0,-s.length);add(st+'া');add(st+'ওয়া');add(st+'নো');add(st)}
 return c}
async function lookupBn(raw){const w=normBn(raw.replace(/[।,.;:!?"'()]/g,''));if(!w)return null;
 for(const x of [w,...(await bnCands(w)).slice(1)]){const r=await getBn(x);if(r&&r.length)return{key:x,list:r,stem:x!==w,orig:w}}
 const lw=w.split(' ');if(lw.length===1&&BF[w])return{key:w,list:[],func:BF[w],orig:w};return null}
async function bnBest(w){if(BF[w])return{en:BF[w],f:1};const r=await lookupBn(w);if(r&&r.list.length)return{en:r.list[0],stem:r.stem,key:r.key};return null}

/* ---------- speech ---------- */
function say(t){if(!t)return;t=String(t);
 if(A&&A.speak){try{A.speak(t,ST.rate,ST.pitch,isBn(t)?'bn-BD':ST.accent);return}catch(e){}}
 if('speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=isBn(t)?'bn-BD':ST.accent;u.rate=ST.rate;u.pitch=ST.pitch;speechSynthesis.speak(u)}else toast('এই ডিভাইসে উচ্চারণ সাপোর্ট নেই')}

/* ---------- nav ---------- */
let stack=[{t:'home'}],ix=0,cur=null,mode='E',curWord=null;
function setMode(m){mode=m;$('#mode').textContent=m==='E'?'E→B':'B→E';$('#q').placeholder=m==='E'?"'EN' text here.":"'BN' text here."}
function nav(s,push=true){if(push){stack=stack.slice(0,ix+1);stack.push(s);ix=stack.length-1}cur=s;draw(s)}
function updTools(){$('#tBack').disabled=ix<=0;$('#tFwd').disabled=ix>=stack.length-1}
async function draw(s){updTools();curWord=null;$$('.cb').forEach(b=>b.classList.toggle('on',s.t==='page'&&b.dataset.go===s.p||s.t==='home'&&b.dataset.go==='home'));hideSugg();
 if(s.t==='home')return home();if(s.t==='q')return doSearch(s.q);if(s.t==='page')return PAGES[s.p](s)}
function show(title,html){$('#title').textContent=title;$('#main').innerHTML=html;$('#main').scrollTop=0}

/* ---------- search ---------- */
let sTimer,sSeq=0;
function hideSugg(){sSeq++;clearTimeout(sTimer);$('#sugg').hidden=true}
$('#q').addEventListener('input',()=>{const v=$('#q').value;$('#clr').hidden=!v;if(v.trim()){const b=isBn(v);if(b&&mode==='E')setMode('B');if(!b&&/[a-z]/i.test(v)&&mode==='B')setMode('E')}clearTimeout(sTimer);sTimer=setTimeout(suggest,120)});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit()}});

/* ---------- Gemini direct chat ---------- */
let GEMINI_CHAT_HISTORY=[];
function openGeminiChat(){
 const state=apiState();
 if(!networkOnline){toast('Gemini Chat-এর জন্য ইন্টারনেট চালু করুন');return}
 if(!state||!state.hasKey){toast('Settings থেকে Gemini API Key যোগ করুন');apiSecurityPage();return}
 if(!GEMINI_SESSION_KEY){try{GEMINI_SESSION_KEY=A&&A.getGeminiApiKeyForSearch?A.getGeminiApiKeyForSearch():null}catch(e){GEMINI_SESSION_KEY=null}}
 if(!GEMINI_SESSION_KEY){toast('Gemini API Key পাওয়া যাচ্ছে না');return}
 modal(`<h2>Gemini Chat</h2><p class="mut small">Gemini-এর সঙ্গে সরাসরি প্রশ্ন–উত্তর করুন। AI-এর উত্তর যাচাই করে নেবেন।</p><div id="geminiChatLog" style="max-height:48vh;overflow:auto;margin:10px 0"><div class="card mut">আপনার প্রশ্ন লিখে Send চাপুন।</div></div><textarea class="f" id="geminiChatInput" rows="3" placeholder="Message Gemini…"></textarea><div class="row" style="margin-top:8px"><button class="btn" id="geminiChatSend">Send</button><button class="btn g" data-close="1">Close</button></div>`);
 $('#geminiChatSend').onclick=sendGeminiChat;
 $('#geminiChatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendGeminiChat()}});
}
async function sendGeminiChat(){
 const input=$('#geminiChatInput'),send=$('#geminiChatSend'),log=$('#geminiChatLog');
 if(!input||!log||!send)return;
 const message=input.value.trim();if(!message)return;
 if(!networkOnline){toast('ইন্টারনেট সংযোগ নেই');return}
 const key=GEMINI_SESSION_KEY;if(!key){toast('Gemini API Key পাওয়া যাচ্ছে না');return}
 input.value='';send.disabled=true;
 GEMINI_CHAT_HISTORY.push({role:'user',parts:[{text:message}]});
 log.innerHTML+='<div class="card"><b>You</b><p>'+esc(message)+'</p></div><div class="card mut" id="geminiChatPending">উত্তর যাচাই করে তৈরি হচ্ছে…</div>';
 log.scrollTop=log.scrollHeight;
 const singleWord=/^[A-Za-z]+(?:['’-][A-Za-z]+)?$/.test(message)||/^[ঀ-৿]+$/.test(message);
 const looksLikeQuestion=/[?？]|\b(what|who|whom|whose|when|where|why|how|which|is|are|was|were|do|does|did|can|could|will|would|should)\b|^(কে|কার|কাকে|কখন|কোথায়|কোথায়|কেন|কী|কি|কিভাবে|কীভাবে|কত|কোন|কোনটি)/i.test(message);
 const asksTranslation=/\b(translate|translation|meaning|pronunciation|বাংলা অর্থ|ইংরেজি অর্থ|অনুবাদ|উচ্চারণ|মানে কী)\b/i.test(message);
 const useGrounding=!singleWord&&looksLikeQuestion&&!asksTranslation;
 const systemText='You are a careful, accurate bilingual English-Bangla tutor and assistant. Your highest priority is correctness, not sounding confident. First identify exactly what the user is asking; answer that question and nothing unrelated. Never invent facts, names, dates, quotations, references, statistics, pronunciations or sources. For factual questions, use the supplied Google Search grounding results when available; prefer reliable primary or official sources, compare conflicting information, and do not claim a source supports something it does not. If reliable evidence is insufficient or sources disagree, clearly say what is uncertain and ask one brief clarification only if needed. Distinguish established facts from estimates, opinions and your own inference. For current or changing facts, mention the date/context and avoid presenting old information as current. For school questions, explain in simple Bangla with correct steps and do not skip important reasoning. For calculations, calculate carefully and show the essential steps. For a single English or Bangla word, provide word, reliable IPA if known, Bangla pronunciation, clear meanings and one short example; do not guess pronunciation. For translation requests, translate naturally and preserve the original meaning. For any other question, answer directly in the user language, in simple Bangla when the user writes Bangla. Keep the answer concise unless detail is requested. If you do not know, say so plainly.';
 const contents=GEMINI_CHAT_HISTORY.slice(-12);
 let last=null,answer='',sources=[];
 for(const model of ['gemini-3.8-flash','gemini-3.5-flash-lite']){
  const controller=window.AbortController?new AbortController():null,timer=controller?setTimeout(()=>controller.abort(),22000):null;
  try{
   const body={systemInstruction:{parts:[{text:systemText}]},contents,generationConfig:{temperature:0.15,maxOutputTokens:1100}};
   if(useGrounding)body.tools=[{googleSearch:{}}];
   const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:controller?controller.signal:undefined,body:JSON.stringify(body)});
   if(!response.ok){const er=await response.json().catch(()=>({}));const e=new Error(er.error&&er.error.message||('HTTP '+response.status));e.status=response.status;throw e}
   const data=await response.json();const candidate=data.candidates?.[0];
   answer=(candidate?.content?.parts||[]).map(p=>p.text||'').join('\n').trim();
   const chunks=candidate?.groundingMetadata?.groundingChunks||[];
   sources=chunks.map(x=>x.web).filter(x=>x&&x.uri).slice(0,5);
   if(!answer)throw new Error('Gemini উত্তর দেয়নি');
   last=null;break;
  }catch(e){last=e;if(!([400,404,408,429,500,502,503,504].includes(e.status)||e.name==='AbortError'))break}
  finally{if(timer)clearTimeout(timer)}
 }
 const pending=$('#geminiChatPending');if(pending)pending.remove();
 if(last||!answer){GEMINI_CHAT_HISTORY.pop();log.innerHTML+='<div class="card warn">দুঃখিত, নির্ভরযোগ্য উত্তর পাওয়া যায়নি: '+esc(last?.message||'সাময়িক সমস্যা')+'. একটু পরে আবার চেষ্টা করুন।</div>'}
 else{
  GEMINI_CHAT_HISTORY.push({role:'model',parts:[{text:answer}]});
  let sourceHtml=sources.length?'<div class="mut small" style="margin-top:8px"><b>তথ্যসূত্র / Sources</b>'+sources.map(x=>'<div><a href="'+esc(x.uri)+'" target="_blank" rel="noopener">'+esc(x.title||x.uri)+'</a></div>').join('')+'</div>':'';
  log.innerHTML+='<div class="card"><b>Gemini</b><p style="white-space:pre-wrap">'+esc(answer)+'</p>'+sourceHtml+'</div>';
 }
 send.disabled=false;log.scrollTop=log.scrollHeight;
}

$('#tSearch').onclick=submit;
$('#geminiChat').onclick=openGeminiChat;$('#clr').onclick=()=>{$('#q').value='';$('#clr').hidden=true;hideSugg();$('#q').focus()};
$('#mode').onclick=()=>{setMode(mode==='E'?'B':'E');suggest()};
function submit(){const v=$('#q').value.trim();if(!v)return;$('#q').blur();nav({t:'q',q:v})}
async function suggest(){const v=$('#q').value.trim(),my=++sSeq,box=$('#sugg');if(!v||v.includes(' ')&&v.split(' ').length>2){box.hidden=true;return}let rows=[];
 if(isBn(v)){const q=normBn(v),s=await J(shBn(q)),i=lb(s.k,q);for(let j=i;j<Math.min(i+8,s.k.length)&&s.k[j].startsWith(q);j++)rows.push([s.k[j],(s.e[s.k[j]]||[]).slice(0,3).join(', ')])}
 else{const q=v.toLowerCase(),s=await J(shEn(q)),i=lb(s.k,q),c=[];for(let j=i;j<s.k.length&&s.k[j].startsWith(q)&&c.length<400;j++)c.push(s.e[s.k[j]]);c.sort((a,b)=>(b.v?1000:0)+(b.z||0)-(a.v?1000:0)-(a.z||0)||a.w.length-b.w.length);rows=c.slice(0,8).map(e=>[e.w,(e.n||[]).slice(0,3).join(', ')])}
 if(my!==sSeq)return;box.innerHTML=rows.map(r=>`<div data-s="${esc(r[0])}"><b>${esc(r[0])}</b><small>${esc(r[1])}</small></div>`).join('');box.hidden=!rows.length}
$('#sugg').addEventListener('click',e=>{const d=e.target.closest('[data-s]');if(d){$('#q').value=d.dataset.s;submit()}});

async function doSearch(q){q=q.trim();$('#q').value=q;$('#clr').hidden=!q;const bn=isBn(q);setMode(bn?'B':(/[a-z]/i.test(q)?'E':mode));
 addHist(q);const words=q.split(/\s+/).filter(Boolean);
 show(q.length>22?q.slice(0,22)+'…':q,'<div class="card mut">খুঁজছি…</div>');
 if(bn){if(words.length>1||/[।?!,]/.test(q)&&words.length>1)return bnSentence(q,words);return bnWord(q)}
 if(words.length>1){const r=await lookupEn(q);if(r)return enWord(r,q);return enSentence(q)}
 return enWord(await lookupEn(q),q)}
function addHist(q){HI=HI.filter(h=>h.w!==q);HI.unshift({w:q,t:Date.now()});HI=HI.slice(0,300);saveHI()}

/* ---------- English entry ---------- */
const sp=(t,cls='sp')=>`<button class="${cls}" data-say="${esc(t)}" aria-label="Listen"><svg viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M4 9v6h4l5 4V5L8 9zM16 8a5 5 0 010 8"/></svg></button>`;
function meaningsHTML(e,ud){
 if(ud&&ud.n&&ud.n.length)return`<div class="mean"><span class="badge">আপনার সংশোধিত অর্থ</span></div>`+ud.n.map(m=>`<div class="mean">• ${esc(m)}</div>`).join('');
 if(e.g&&e.g.length)return e.g.map(([p,ms])=>`<div class="mean"><span class="pos">${esc(POSN[p]||p)}</span>${ms.map(esc).join(' ; ')}</div>`).join('');
 if(e.n&&e.n.length)return`<div class="mean">${e.n.slice(0,12).map(esc).join(' ; ')}</div>`;return''}
function trustBadge(e,ud){if(ud&&ud.n)return'<span class="badge">ব্যবহারকারী-সংশোধিত</span>';if(e.v)return'<span class="badge">✓ যাচাইকৃত অর্থ</span>';if(e.n)return`<span class="badge w">${e.q?'⚠ কম নির্ভরযোগ্য ডেটা':'ডেটাসেট থেকে'}</span>`;return''}
async function entryHTML(key,e,ud,lemma){
 const pron=(ud&&ud.b)||e.b;let h=`<div class="card"><div class="row"><h2 class="word">${esc(key)}</h2>${sp(key)}<button class="sp" data-bm="${esc(key)}" aria-label="Bookmark"><svg viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button></div>
 <div class="row" style="margin:6px 0">${e.i?`<span class="ipa">/${esc(e.i)}/</span>`:''}${pron?`<span class="chip">${esc(pron)}</span>`:''}${trustBadge(e,ud)}</div>`;
 if(lemma)h+=`<div class="mut small">"${esc(lemma)}" শব্দের রূপ</div>`;
 h+=meaningsHTML(e,ud);
 if(e.o&&e.o.length&&!e.n)h+=`<div class="mut">রূপ: ${e.o.map(o=>`<a class="lnk" data-q="${esc(o)}">${esc(o)}</a>`).join('')}</div>`;
 if(e.p&&!e.n&&!e.s)h+=`<div class="warn">এই শব্দের উচ্চারণ আছে, কিন্তু অর্থ ডেটাসেটে নেই। "Add or Edit Words" থেকে নিজে যোগ করতে পারেন, অথবা অনলাইন অনুবাদ ব্যবহার করুন।</div><button class="btn" data-ai-search="${esc(key)}">Gemini API দিয়ে অর্থ খুঁজুন</button> <button class="btn g" data-online="${esc(key)}">MyMemory অনুবাদ</button>`;
 h+='</div>';
 if(e.f){const f=e.f,rows=[];if(f.n)rows.push(['Plural',f.n]);if(f.v)rows.push(['Verb forms','3rd: '+f.v[0]+' · -ing: '+f.v[1]+' · past: '+f.v[2]+' · pp: '+f.v[3]]);if(f.a)rows.push(['Comparison',f.a]);
  if(rows.length)h+=`<div class="card"><h3>Forms · রূপভেদ</h3><table>${rows.map(r=>`<tr><th>${r[0]}</th><td>${esc(Array.isArray(r[1])?r[1].join(', '):r[1])}</td></tr>`).join('')}</table></div>`}
 if(ST.wn&&e.s){h+='<div class="card"><h3>Definitions · সংজ্ঞা (English)</h3>';for(const[p,ss]of e.s){h+=`<div><span class="pos">${esc(POSN[p]||p)}</span></div>`;ss.slice(0,4).forEach(([d,ex,sy,an],i)=>{h+=`<div class="sense"><div>${i+1}. ${esc(d)}</div>${(ex||[]).slice(0,1).map(x=>`<div class="ex">“${esc(x)}”</div>`).join('')}${sy&&sy.length?`<div class="syn small mut">Synonyms: ${sy.slice(0,6).map(s=>`<a data-q="${esc(s)}">${esc(s)}</a>`).join('')}</div>`:''}${an&&an.length?`<div class="syn small mut">Antonyms: ${an.slice(0,4).map(s=>`<a data-q="${esc(s)}">${esc(s)}</a>`).join('')}</div>`:''}</div>`})}h+='</div>'}
 if(e.x&&e.x.length)h+=`<div class="card"><h3>Examples · উদাহরণ</h3>${e.x.slice(0,3).map(x=>`<div class="ex" style="font-style:normal">• ${esc(x)} ${sp(x)}</div>`).join('')}</div>`;
 return h}
async function enWord(r,q){if(!r){const hit=cachedOnline(q);if(hit){renderGeminiResult(q,hit);return}if(networkOnline&&apiPinReady())return askGemini(q);return notFound(q)}
 curWord=r.key;let h='';
 if(r.lemma){h+=await entryHTML(r.key,r.e,r.ud,r.lemma);h+='<h2 class="sec">মূল শব্দ</h2>'+await entryHTML(r.lemma,r.le,UD[r.lemma])}else h+=await entryHTML(r.key,r.e,r.ud);
 show(r.key,h);if(ST.auto)say(r.key)}
async function notFound(q){const w=q.toLowerCase();let sim=[];if(!isBn(q)){const s=await J(shEn(w)),i=lb(s.k,w.slice(0,Math.max(2,w.length-2)));for(let j=i;j<Math.min(i+400,s.k.length);j++){if(!s.k[j].startsWith(w.slice(0,2)))break;if(Math.abs(s.k[j].length-w.length)<=2&&lev(s.k[j],w)<=2)sim.push(s.k[j])}sim=sim.slice(0,10)}
 const api=apiState(),ai=api&&api.hasKey&&networkOnline;
 show(q,`<div class="card"><h3>"${esc(q)}" পাওয়া যায়নি</h3><p class="mut">অফলাইন ডেটায় শব্দটি নেই।${sim.length?'<br>আপনি কি বোঝাতে চেয়েছেন:':''}</p>${sim.map(x=>`<a class="lnk" data-q="${esc(x)}">${esc(x)}</a>`).join('')}<p>${ai?`<button class="btn" data-ai-search="${esc(q)}">Gemini API দিয়ে খুঁজুন</button>`:''} <button class="btn g" data-online="${esc(q)}">অনলাইনে অনুবাদ</button> <button class="btn g" data-add="${esc(q)}">নিজে যোগ করুন</button></p></div>`)}
function lev(a,b){const d=[];for(let i=0;i<=a.length;i++)d[i]=[i];for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]}

/* ---------- English sentence ---------- */
let PH=null;async function phr(){return PH||(PH=await fetch('phrases.json').then(r=>r.json()).catch(()=>[]))}
const normS=s=>s.toLowerCase().replace(/[^a-z0-9ঀ-৿' ]/g,' ').replace(/\s+/g,' ').trim();
async function phraseHit(q){const n=normS(q),p=await phr();return p.find(x=>normS(x[1])===n||normS(x[2])===n)||null}
function tenseHint(s){const l=' '+s.toLowerCase().replace(/[^a-z' ]/g,' ')+' ';const o=[];
 if(/\?\s*$/.test(s)||/^\s*(do|does|did|is|are|was|were|have|has|had|can|could|will|would|shall|should|may|what|where|when|why|who|how)\b/i.test(s))o.push('প্রশ্নবোধক বাক্য (Interrogative)');
 if(/ (will|shall) /.test(l))o.push('Future tense (ভবিষ্যৎকাল)');else if(/ (have|has|had) (been )?[a-z]+(ed|en|t|ne) /.test(l)||/ (have|has) been /.test(l))o.push('Perfect tense (পুরাঘটিত/বর্তমান পূর্ণ)');
 else if(/ (am|is|are|was|were) [a-z]+ing /.test(l))o.push(/ (was|were) /.test(l)?'Past continuous (ঘটমান অতীত)':'Present continuous (ঘটমান বর্তমান)');
 else if(/ [a-z]+ed /.test(l)||/ (was|were|did|went|came|saw|took|made|got|had) /.test(l))o.push('Past tense (অতীতকাল)');else o.push('সম্ভবত Present tense (বর্তমানকাল)');
 if(/ (not|n't|never|no) /.test(l)||/n't/.test(s))o.push('Negative (নেতিবাচক)');return o}
async function enSentence(q){const cached=cachedOnline(q);if(cached){renderGeminiResult(q,cached);return}if(networkOnline&&apiPinReady()){await askGemini(q);return}const words=q.match(/[A-Za-z]+(?:'[a-z]+)?/g)||[];const hit=await phraseHit(q);let h='';
 if(hit)h+=`<div class="card"><h3>✓ বাক্যাংশ মিলেছে (যাচাইকৃত অনুবাদ)</h3><div class="row"><b style="font-size:18px">${esc(hit[1])}</b>${sp(hit[1])}</div><div class="mean">${esc(hit[2])}</div></div>`;
 else h+=`<div class="card"><div class="row"><b style="font-size:19px">${esc(q)}</b>${sp(q)}</div><div class="warn">পুরো বাক্যের স্বয়ংক্রিয় অনুবাদ অফলাইনে সম্ভব নয়। নিচে প্রতিটি শব্দের অর্থ ও উচ্চারণ দেওয়া হলো। পুরো বাক্যের বাংলা চাইলে "অনলাইন অনুবাদ" চাপুন।</div><button class="btn" data-ai-search="${esc(q)}">Gemini API দিয়ে অনুবাদ</button> <button class="btn g" data-online="${esc(q)}">অনলাইন অনুবাদ</button><div id="onl"></div></div>`;
 const rows=[];for(const w of words){let r=await lookupEn(w.replace(/'s$/,''));const k=w.toLowerCase();let m='',pr='',ip='';const e=r&&(r.lemma?r.le:r.e);if(r){const u=r.ud||UD[r.lemma||''];m=u&&u.n?u.n.slice(0,2).join(', '):(e.n||[]).slice(0,2).join(', ');pr=(r.e&&r.e.b)||(e&&e.b)||'';ip=(r.e&&r.e.i)||(e&&e.i)||''}rows.push(`<tr><td><a class="lnk" data-q="${esc(w)}">${esc(w)}</a>${r&&r.lemma?`<div class="mut small">← ${esc(r.lemma)}</div>`:''}</td><td class="small">${ip?'/'+esc(ip)+'/':''}<br>${esc(pr)}</td><td>${esc(m)||'<span class="mut">—</span>'}</td></tr>`)}
 h+=`<div class="card"><h3>শব্দ অনুযায়ী · Word by word</h3><table><tr><th>Word</th><th>Pronunciation</th><th>অর্থ</th></tr>${rows.join('')}</table></div>`;
 h+=`<div class="card"><h3>Grammar · ব্যাকরণ ইঙ্গিত</h3>${tenseHint(q).map(x=>`<div>• ${x}</div>`).join('')}<div class="mut small" style="margin-top:6px">স্বয়ংক্রিয় অনুমান; নিশ্চিত হতে Grammar সেকশন দেখুন।</div><button class="btn g" data-go="grammar" style="margin-top:8px">Grammar খুলুন</button></div>`;
 show(q.length>22?q.slice(0,22)+'…':q,h);curWord=q}

/* ---------- Bangla word / sentence ---------- */
async function bnWord(q){const r=await lookupBn(q);curWord=null;
 if(!r){const hit=cachedOnline(q);if(hit){renderGeminiResult(q,hit);return}const p=await phraseHit(q);if(p)return bnPhrase(p);if(networkOnline&&apiPinReady())return askGemini(q);const api=apiState(),ai=api&&api.hasKey&&networkOnline;return show(q,`<div class="card"><h3>"${esc(q)}" পাওয়া যায়নি</h3><p class="mut">অফলাইন ডেটায় শব্দটি নেই। এটি কোনো রূপভেদ বা বিরল শব্দ হতে পারে।</p>${ai?`<button class="btn" data-ai-search="${esc(q)}">Gemini API দিয়ে খুঁজুন</button>`:''} <button class="btn g" data-online="${esc(q)}">অনলাইনে অনুবাদ</button> <button class="btn g" data-add="${esc(q)}">নিজে যোগ করুন</button></div>`)}
 let h=`<div class="card"><div class="row"><h2 class="word">${esc(r.orig)}</h2></div>${r.stem?`<div class="mut small">মূল শব্দ: <b>${esc(r.key)}</b></div>`:''}`;
 if(r.func){h+=`<div class="mean">${esc(r.func)}</div></div>`;return show(q,h)}
 h+=`<div class="mut small">${isBn(r.key)?'ইংরেজি সমতুল্য শব্দ (প্রাসঙ্গিকতা অনুযায়ী):':''}</div></div>`;
 const top=r.list.slice(0,14);const ents=await Promise.all(top.map(w=>getEn(w)));
 for(let i=0;i<top.length;i++){const w=top[i],e=ents[i]||{w};const m=(UD[w]&&UD[w].n)||e.n||[];
  h+=`<div class="card" data-q="${esc(w)}" style="cursor:pointer"><div class="row"><b style="font-size:21px;font-family:var(--serif)">${esc(w)}</b>${sp(w)}${e.v?'<span class="badge">✓</span>':''}</div><div class="row" style="margin:4px 0">${e.i?`<span class="ipa">/${esc(e.i)}/</span>`:''}${e.b?`<span class="chip">${esc(e.b)}</span>`:''}</div><div class="mut">${esc(m.slice(0,5).join(' ; '))}</div></div>`}
 if(r.list.length>14)h+=`<div class="mut small">আরও ${r.list.length-14}টি সম্ভাব্য শব্দ আছে। সবচেয়ে প্রাসঙ্গিকগুলো উপরে দেখানো হয়েছে।</div>`;
 show(q,h)}
function bnPhrase(p){show(p[2],`<div class="card"><h3>✓ বাক্যাংশ মিলেছে</h3><div class="mean">${esc(p[2])}</div><div class="row"><b style="font-size:20px">${esc(p[1])}</b>${sp(p[1])}</div></div>`)}
async function bnSentence(q,words){const cached=cachedOnline(q);if(cached){renderGeminiResult(q,cached);return}if(networkOnline&&apiPinReady()){await askGemini(q);return}const hit=await phraseHit(q);if(hit)return bnPhrase(hit);const rows=[],eng=[];
 for(const w of words){const clean=w.replace(/[।,.;:!?"'()]/g,'');if(!clean)continue;const r=await bnBest(clean);let en=r?r.en:'';let ip='',pr='';if(r&&!r.f&&r.en){const e=await getEn(r.en);if(e){ip=e.i||'';pr=e.b||''}}eng.push(en||'?');rows.push(`<tr><td>${esc(clean)}${r&&r.stem?`<div class="mut small">← ${esc(r.key)}</div>`:''}</td><td>${en?`<a class="lnk" data-q="${esc(en.split(' / ')[0])}">${esc(en)}</a>`:'<span class="mut">—</span>'}</td><td class="small">${ip?'/'+esc(ip)+'/':''}<br>${esc(pr)}</td></tr>`)}
 show(q.slice(0,22)+'…',`<div class="card"><div class="row"><b style="font-size:19px">${esc(q)}</b></div><div class="warn">অফলাইনে পুরো বাক্যের নিখুঁত অনুবাদ সম্ভব নয়; নিচে শব্দ ধরে ধরে ইংরেজি দেওয়া হলো (শব্দক্রম ও ব্যাকরণ ইংরেজির মতো নাও হতে পারে)। সম্পূর্ণ ইংরেজি বাক্য পেতে "অনলাইন অনুবাদ" চাপুন।</div><div class="mean"><b>${esc(eng.join(' '))}</b></div><button class="btn" data-ai-search="${esc(q)}">Gemini API দিয়ে অনুবাদ</button> <button class="btn g" data-online="${esc(q)}">অনলাইন অনুবাদ</button><div id="onl"></div></div><div class="card"><h3>শব্দ অনুযায়ী</h3><table><tr><th>বাংলা</th><th>English</th><th>উচ্চারণ</th></tr>${rows.join('')}</table></div>`)}

/* ---------- online translate ---------- */
async function online(q){
 const bn=isBn(q),box=$('#onl');
 const render=m=>{if(box){box.innerHTML=m}else{show(q,m)}};
 render('<div class="card mut">MyMemory থেকে অনুবাদ হচ্ছে…</div>');
 try{
  const d=await fetchMyMemory(q);storeOnline(q,d);
  const h=bn?`<div class="card"><h3>অনলাইন অনুবাদ · MyMemory</h3><div class="mean">${esc(q)} → ${esc(d.english_word)}</div><p class="mut small">মেশিন অনুবাদে ভুল থাকতে পারে। ফলটি অফলাইনে ব্যবহারের জন্য সংরক্ষণ করা হয়েছে।</p></div>`:`<div class="card"><h3>অনলাইন অনুবাদ · MyMemory</h3><div class="mean">${esc(d.bangla_meanings[0]||'')}</div><p class="mut small">মেশিন অনুবাদে ভুল থাকতে পারে। ফলটি অফলাইনে ব্যবহারের জন্য সংরক্ষণ করা হয়েছে।</p></div>`;
  render(h);
 }catch(e){
  const h='<div class="card"><h3>অনলাইন অনুবাদ ব্যর্থ</h3><p class="warn">ইন্টারনেট সংযোগ বা MyMemory সার্ভারে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।</p><button class="btn g" data-online="'+esc(q)+'">আবার চেষ্টা করুন</button></div>';
  render(h);
 }
}
/* ---------- pages ---------- */
let META={};fetch('meta.json').then(r=>r.json()).then(m=>META=m).catch(()=>{});
async function home(){const m=META.words?META:await fetch('meta.json').then(r=>r.json()).catch(()=>({}));META=m;
 const w=(m.wotd||['serendipity'])[Math.floor(Date.now()/864e5)%(m.wotd||['x']).length];const e=await getEn(w)||{};
 const fmt=n=>(n||0).toLocaleString('en-US');
 show('Home',`<div class="hero"><small>Word of the day · আজকের শব্দ</small><div class="row"><h2 class="word" data-q="${esc(w)}" style="cursor:pointer">${esc(w)}</h2>${sp(w)}</div>${e.i?`<div>/${esc(e.i)}/ · ${esc(e.b||'')}</div>`:''}<div style="margin-top:6px">${esc((e.n||[]).slice(0,3).join(' ; '))}</div></div>
 <div class="grid"><button class="tile" data-go="grammar"><i>📘</i><b>Grammar</b><span>ব্যাকরণ ও অনুশীলন</span></button><button class="tile" data-go="phrases"><i>💬</i><b>Phrasebook</b><span>দৈনন্দিন বাক্য</span></button><button class="tile" data-go="games"><i>🎮</i><b>Games</b><span>কুইজ ও শব্দ খেলা</span></button><button class="tile" data-go="bookmarks"><i>🔖</i><b>Bookmark</b><span>${BM.length}টি সংরক্ষিত</span></button></div>
 <div class="card" style="margin-top:12px"><h3>কীভাবে খুঁজবেন</h3><div class="mut">ইংরেজি বা বাংলা — যেকোনো শব্দ বা বাক্য লিখুন, ভাষা নিজে থেকেই শনাক্ত হবে। 🎤 বলে খুঁজুন, 📷 ছবি থেকে লেখা পড়ুন।</div></div>
 <div class="mut small" style="text-align:center">${fmt(m.words)} শব্দ · ${fmt(m.bangla)}টির বাংলা অর্থ · ${fmt(m.verified)}টি যাচাইকৃত · Offline dictionary · Online AI</div>`)}
const PAGES={
 bookmarks(){show('Bookmark',BM.length?`<div class="card list">${BM.map(w=>`<div class="it" data-q="${esc(w)}"><div class="t"><b>${esc(w)}</b></div><button class="sp" data-rmbm="${esc(w)}">✕</button></div>`).join('')}</div>`:'<div class="card mut">কোনো বুকমার্ক নেই। শব্দের পাশের 🔖 বা নিচের টুলবারের বুকমার্ক বাটন চাপুন।</div>')},
 history(){show('History',HI.length?`<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="btn g" id="clrH">সব মুছুন</button></div><div class="card list">${HI.map(h=>`<div class="it" data-q="${esc(h.w)}"><div class="t"><b>${esc(h.w)}</b><span>${new Date(h.t).toLocaleString()}</span></div></div>`).join('')}</div>`:'<div class="card mut">ইতিহাস খালি।</div>');const b=$('#clrH');if(b)b.onclick=()=>{HI=[];saveHI();PAGES.history()}},
 async phrases(s){const p=await phr();const cats=[...new Set(p.map(x=>x[0]))];const c=(s&&s.c)||cats[0];show('Phrasebook',`<div class="tabs">${cats.map(x=>`<button class="${x===c?'on':''}" data-pc="${esc(x)}">${esc(x)}</button>`).join('')}</div><div class="card list">${p.filter(x=>x[0]===c).map(x=>`<div class="it"><div class="t"><b>${esc(x[1])}</b><span style="white-space:normal">${esc(x[2])}</span></div>${sp(x[1])}</div>`).join('')}</div>`)},
 grammar(){GR().then(g=>show('Grammar',`<div class="card" style="background:var(--chip)"><b>ইংরেজি ব্যাকরণ</b><div class="mut small">প্রতিটি টপিকে নিয়ম, উদাহরণ ও ১০টি MCQ অনুশীলন আছে।</div></div><div class="card list">${g.map((t,i)=>`<div class="it" data-gt="${i}"><div class="t"><b>${esc(t.title)}</b><span>${esc(t.title_bn)}</span></div>›</div>`).join('')}</div>`))},
 gtopic(s){GR().then(g=>{const t=g[s.i];show(t.title,`<div class="card"><h2 style="margin:0">${esc(t.title_bn)}</h2><p>${esc(t.intro_bn)}</p></div>${t.sections.map(x=>`<div class="card"><h3>${esc(x.h)}</h3>${x.bn?`<p>${esc(x.bn)}</p>`:''}${(x.points||[]).map(p=>`<div>• ${esc(p)}</div>`).join('')}${(x.examples||[]).map(e=>`<div style="margin-top:8px"><div class="row"><b>${esc(e[0])}</b>${sp(e[0])}</div><div class="mut">${esc(e[1])}</div></div>`).join('')}</div>`).join('')}${(t.tips_bn||[]).length?`<div class="card"><h3>টিপস</h3>${t.tips_bn.map(x=>`<div>💡 ${esc(x)}</div>`).join('')}</div>`:''}<button class="btn a" data-gp="${s.i}" style="width:100%">অনুশীলন (১০টি MCQ)</button>`)})},
 gpractice(s){GR().then(g=>{const t=g[s.i];mcq(t.title+' · Practice',t.practice.map(q=>({q:q.q,o:q.options,a:q.options.indexOf(q.answer)>=0?q.options.indexOf(q.answer):(typeof q.answer==='number'?q.answer:'ABCD'.indexOf(String(q.answer).trim()[0])),w:q.why_bn})),'gr'+s.i)})},
 games(){show('Games',`<div class="grid"><button class="tile" data-game="en2bn"><i>🔤</i><b>English → বাংলা</b><span>সঠিক অর্থ বাছাই</span></button><button class="tile" data-game="bn2en"><i>🔡</i><b>বাংলা → English</b><span>সঠিক শব্দ বাছাই</span></button><button class="tile" data-game="scr"><i>🧩</i><b>Word Scramble</b><span>এলোমেলো অক্ষর সাজান</span></button><button class="tile" data-game="pron"><i>🔊</i><b>Listen &amp; Choose</b><span>শুনে শব্দ চিনুন</span></button></div><div class="card" style="margin-top:12px"><h3>সর্বোচ্চ স্কোর</h3>${['en2bn','bn2en','scr','pron'].map(k=>`<div class="row">${k}: <b>${LS.get('best_'+k,0)}/10</b></div>`).join('')}</div>`)},
 settings(){const as=apiState();show('Settings',`<div class="card"><div class="sw"><span>থিম</span><select class="f" id="sTheme" style="width:auto;margin:0"><option value="indigo">Indigo</option><option value="green">Emerald</option><option value="rose">Rose</option><option value="dark">Dark</option></select></div><div class="sw"><span>লেখার আকার</span><input type="range" id="sFs" min="14" max="22" value="${ST.fs}"></div><div class="sw"><span>শব্দ খুললে নিজে থেকে উচ্চারণ</span><input type="checkbox" id="sAuto" ${ST.auto?'checked':''}></div><div class="sw"><span>English সংজ্ঞা (WordNet) দেখান</span><input type="checkbox" id="sWn" ${ST.wn?'checked':''}></div></div><div class="card"><h3>Gemini AI Security</h3><p class="mut">Gemini API Key Android Keystore দিয়ে encrypt করা থাকে এবং APK-তে রাখা হয় না।</p><div class="security-status"><div>PIN protection: <b>${as&&as.hasPin?'enabled':'not set'}</b></div><div>Gemini API key: <b>${as&&as.hasKey?'saved (hidden)':'not set'}</b></div></div><button class="btn" id="apiSecurityOpen" style="width:100%;margin-top:12px">Open Gemini AI Security</button></div><button class="btn" data-act="pron" style="width:100%;margin-bottom:10px">Pronunciation Settings</button><button class="btn g" data-act="clearAll" style="width:100%">ইতিহাস ও বুকমার্ক মুছুন</button>`);$('#sTheme').value=ST.theme;$('#sTheme').onchange=e=>{ST.theme=e.target.value;saveST();applyST()};$('#sFs').oninput=e=>{ST.fs=+e.target.value;saveST();applyST()};$('#sAuto').onchange=e=>{ST.auto=e.target.checked;saveST()};$('#sWn').onchange=e=>{ST.wn=e.target.checked;saveST()};$('#apiSecurityOpen').onclick=apiSecurityPage},
 themes(){PAGES.settings();toast('থিম এখান থেকে বদলান')},
 words(){const ks=Object.keys(UD);show('Add or Edit Words',`<div class="card"><h3>নতুন শব্দ যোগ করুন বা ভুল অর্থ ঠিক করুন</h3><label>English শব্দ</label><input class="f" id="uw" autocapitalize="off"><label>বাংলা অর্থ (কমা দিয়ে আলাদা করুন)</label><input class="f" id="un"><label>বাংলা উচ্চারণ (ঐচ্ছিক)</label><input class="f" id="ub"><button class="btn" id="uSave" style="width:100%">সংরক্ষণ</button></div><div class="card list"><h3>আপনার শব্দ (${ks.length})</h3>${ks.map(k=>`<div class="it"><div class="t" data-q="${esc(k)}"><b>${esc(k)}</b><span>${esc((UD[k].n||[]).join(', '))}</span></div><button class="sp" data-edit="${esc(k)}">✎</button><button class="sp" data-rmud="${esc(k)}">✕</button></div>`).join('')||'<div class="mut">এখনও কিছু নেই</div>'}</div>`);
  $('#uSave').onclick=()=>{const w=$('#uw').value.trim().toLowerCase(),n=$('#un').value.split(/[,،;]/).map(x=>x.trim()).filter(Boolean);if(!w||!n.length)return toast('শব্দ ও অর্থ দিন');UD[w]={n,b:$('#ub').value.trim()};saveUD();toast('সংরক্ষিত');PAGES.words()}},
 faq(){show('Frequently Asked Questions',[['অ্যাপ কি অফলাইনে চলে?','হ্যাঁ। অভিধান, উচ্চারণ ও গ্রামার ইন্টারনেট ছাড়া চলে। শুধু "অনলাইন অনুবাদ" ও Drive সুবিধায় ইন্টারনেট লাগে।'],['বাংলা লিখলে ইংরেজি পাওয়া যায়?','হ্যাঁ। ভাষা নিজে শনাক্ত হয়। বিভক্তি/ক্রিয়ার রূপ (যেমন "বইগুলো", "যাচ্ছি") ভেঙে মূল শব্দ খোঁজা হয়।'],['কোনো অর্থ ভুল দেখলে?','"Add or Edit Words" থেকে নিজে সঠিক অর্থ বসান; সেটিই এরপর দেখানো হবে। ✓ চিহ্নিত শব্দের অর্থ হাতে যাচাই করা, বাকিগুলো ডেটাসেট থেকে।'],['উচ্চারণ কতটা নিখুঁত?','IPA (আমেরিকান ইংরেজি, CMU) নির্ভরযোগ্য। বাংলা হরফে উচ্চারণ আনুমানিক। 🔊 বাটনে শুনে নিন।'],['পুরো বাক্যের অনুবাদ?','অফলাইনে শব্দ ধরে ধরে অর্থ ও ব্যাকরণ ইঙ্গিত দেওয়া হয়। পুরো অনুবাদ অনলাইনে (মেশিন অনুবাদ)।'],['Backup কীভাবে?','Drawer → Backup in the file system। সেভ করার সময় ফোনের ফাইল-মেনু থেকে Google Drive বেছে নিলে সেখানে জমা হবে।']].map(x=>`<div class="card"><b>${x[0]}</b><div class="mut">${x[1]}</div></div>`).join(''))},
 about(){show('About',`<div class="card" style="text-align:center"><img src="logo.svg" width="84" height="84" style="border-radius:22px"><h2>English &amp; Bangla Dictionary</h2><div class="mut">Version 1.1 · Online + Offline</div></div><div class="card"><div>${(META.words||0).toLocaleString()} শব্দ, উচ্চারণ (IPA + বাংলা), WordNet সংজ্ঞা, ব্যাকরণ গাইড, বাক্যাংশ ও গেমস।</div></div>`)},
 copyright(){show('Copyright',`<div class="card"><p>ডেটা উৎস:</p><p>• Princeton WordNet 3.1 (WordNet License)<br>• CMU Pronouncing Dictionary (BSD)<br>• MinhasKamal/BengaliDictionary (GPL-3.0)<br>• lumos E2B database (MIT)<br>• wordfreq (Apache-2.0) · Noto Sans Bengali, Inter, Source Serif (OFL) · Tesseract.js (Apache-2.0)</p><p class="mut">গ্রামার ও বাক্যাংশ কনটেন্ট এই অ্যাপের জন্য লেখা।</p></div>`)},
 disclaimer(){show('Disclaimer',`<div class="card"><p>এই অভিধানের বড় অংশ স্বয়ংক্রিয়ভাবে সংকলিত ডেটা। ✓ চিহ্নিত শব্দগুলো ছাড়া অন্য শব্দের বাংলা অর্থে ভুল বা অপ্রচলিত শব্দ থাকতে পারে।</p><p>বাংলা হরফে উচ্চারণ আনুমানিক। বাক্য অনুবাদ নিখুঁত নয়; গুরুত্বপূর্ণ ক্ষেত্রে (আইন, চিকিৎসা, চুক্তি) পেশাদারের সাহায্য নিন।</p></div>`)},
 remads(){show('Remove ads',`<div class="card"><h3>এই অ্যাপে কোনো বিজ্ঞাপন নেই 🎉</h3><p class="mut">বিজ্ঞাপন মুক্ত রাখতেই এটি তৈরি। আলাদা কোনো কেনাকাটার দরকার নেই।</p></div>`)}
};
let _GR;const GR=()=>_GR||(_GR=fetch('grammar.json').then(r=>r.json()).catch(()=>[]));
document.addEventListener('click',e=>{const t=e.target.closest('[data-gt]');});

/* ---------- MCQ + games ---------- */
function mcq(title,qs,bestKey){let i=0,sc=0;show(title,'');function step(){const q=qs[i];if(!q){const b=LS.get('best_'+bestKey,0);if(sc>b)LS.set('best_'+bestKey,sc);return $('#main').innerHTML=`<div class="card" style="text-align:center"><h2>স্কোর ${sc}/${qs.length}</h2><div class="bar"><i style="width:${sc/qs.length*100}%"></i></div><p>${sc>=qs.length*.8?'অসাধারণ! 🎉':sc>=qs.length*.5?'ভালো, আরও অনুশীলন করুন':'আবার চেষ্টা করুন'}</p><button class="btn" id="again">আবার খেলুন</button></div>`,$('#again').onclick=()=>{i=0;sc=0;step()}}
  $('#main').innerHTML=`<div class="mut small">প্রশ্ন ${i+1}/${qs.length} · স্কোর ${sc}</div><div class="bar"><i style="width:${i/qs.length*100}%"></i></div><div class="card"><div class="row"><b style="font-size:19px">${esc(q.q)}</b>${q.say?sp(q.say):''}</div>${q.o.map((o,k)=>`<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}<div id="why" class="mut" style="margin-top:8px"></div></div>`;
  if(q.say&&q.auto)say(q.say);let done=0;$$('.opt').forEach(b=>b.onclick=()=>{if(done)return;done=1;const k=+b.dataset.k;if(k===q.a){sc++;b.classList.add('ok')}else{b.classList.add('no');$$('.opt')[q.a].classList.add('ok')}if(q.w)$('#why').textContent=q.w;$('#main').insertAdjacentHTML('beforeend','<button class="btn" id="nx" style="width:100%;margin-top:6px">পরের প্রশ্ন</button>');$('#nx').onclick=()=>{i++;step()}})}step()}
let QZ;const QP=()=>QZ||(QZ=fetch('quiz.json').then(r=>r.json()).catch(()=>[]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
async function game(k){const Q=await QP();if(Q.length<10)return toast('ডেটা লোড হয়নি');const pick=shuf(Q).slice(0,10),qs=[];
 for(const it of pick){const[w,pos,m,ip]=it,others=shuf(Q.filter(x=>x[0]!==w&&x[1]===pos)).slice(0,3);if(others.length<3)continue;
  if(k==='en2bn'){const o=shuf([m,...others.map(x=>x[2])]);qs.push({q:w,say:w,o,a:o.indexOf(m)})}
  else if(k==='bn2en'){const o=shuf([w,...others.map(x=>x[0])]);qs.push({q:m,o,a:o.indexOf(w)})}
  else if(k==='pron'){const o=shuf([w,...others.map(x=>x[0])]);qs.push({q:'শুনে সঠিক শব্দটি বাছুন',say:w,auto:1,o,a:o.indexOf(w)})}
  else{let s=w;for(let t=0;t<5&&s===w;t++)s=shuf(w.split('')).join('');const o=shuf([w,...shuf(w.split('')).join('')?[0,1,2].map(()=>shuf(w.split('')).join('')).filter(x=>x!==w):[]]);while(o.length<4)o.push(shuf(w.split('')).join('')+'');qs.push({q:s+'  →  '+m,o:[...new Set(o)].slice(0,4),a:[...new Set(o)].slice(0,4).indexOf(w)})}}
 const t={en2bn:'English → বাংলা',bn2en:'বাংলা → English',scr:'Word Scramble',pron:'Listen & Choose'}[k];mcq(t,qs.filter(x=>x.a>=0),k)}

/* ---------- modal / drawer / menu ---------- */
function modal(h){const m=$('#modal');m.innerHTML='<div class="box">'+h+'</div>';m.hidden=false}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal'||e.target.dataset.close)$('#modal').hidden=true});
function pronModal(){modal(`<h2>Pronunciation Settings</h2><label>গতি (${ST.rate})</label><input type="range" id="pr" min="0.4" max="1.5" step="0.1" value="${ST.rate}" style="width:100%"><label>পিচ (${ST.pitch})</label><input type="range" id="pp" min="0.6" max="1.6" step="0.1" value="${ST.pitch}" style="width:100%"><label>উচ্চারণ ধরন</label><select class="f" id="pa"><option value="en-US">American (US)</option><option value="en-GB">British (UK)</option><option value="en-IN">Indian</option></select><div class="row"><button class="btn a" id="pt">Test</button><button class="btn" data-close="1">Done</button></div><p class="mut small">আওয়াজ ফোনের Text-to-Speech ইঞ্জিনের উপর নির্ভর করে। আওয়াজ না এলে ফোনের System settings → Text-to-speech এ English ভয়েস ডাউনলোড করুন।</p>`);$('#pa').value=ST.accent;
 $('#pr').oninput=e=>{ST.rate=+e.target.value;saveST()};$('#pp').oninput=e=>{ST.pitch=+e.target.value;saveST()};$('#pa').onchange=e=>{ST.accent=e.target.value;saveST()};$('#pt').onclick=()=>say('Hello! This is a pronunciation test.')}
const DI=[['🔖','Bookmark','bookmarks'],['🕘','History','history'],['🎮','Games','games'],['⚙️','Settings','settings'],['✏️','Add or Edit Words','words'],['🚫','Remove ads','remads'],['🔊','Pronunciation Settings','act:pron'],['🎨','App themes','themes'],['📱','System settings','act:sys'],'-',['💾','Backup in the file system','act:bk'],['☁️','Backup in Google Drive','act:bkd'],['📂','Restore from the file','act:rs'],['☁️','Restore from Google Drive','act:rsd'],'-',['✉️','Email me your comments','act:mail'],['©️','Copyright','copyright'],['⚠️','Disclaimer','disclaimer'],['ℹ️','About','about']];
$('#drawer').innerHTML=`<div class="dh"><img src="logo.svg" alt=""><b>English &amp; Bangla Dictionary</b><span>ইংরেজি ⇄ বাংলা · Online + Offline</span></div>`+DI.map(d=>d==='-'?'<hr>':`<button class="di" data-d="${d[2]}"><span>${d[0]}</span>${d[1]}</button>`).join('');
const openD=o=>{$('#drawer').classList.toggle('open',o);$('#scrim').hidden=!o;$('#drawer').setAttribute('aria-hidden',!o)};
$('#bMenu').onclick=()=>openD(true);$('#scrim').onclick=()=>{openD(false);$('#menu').hidden=true;};
const MENU=[['Settings','settings'],['Remove ads','remads'],['Rate the dictionary','act:rate'],['Frequently Asked Questions','faq'],['Share','act:share']];
$('#menu').innerHTML=MENU.map(m=>`<button data-d="${m[1]}">${m[0]}</button>`).join('');
$('#bMore').onclick=e=>{e.stopPropagation();$('#menu').hidden=!$('#menu').hidden};
document.addEventListener('click',e=>{if(!e.target.closest('#menu,#bMore'))$('#menu').hidden=true});

/* ---------- backup ---------- */
function backupData(){return JSON.stringify({app:'EnglishBanglaDictionary',v:3,bm:BM,hi:HI,ud:UD,st:ST,t:Date.now()})}
function saveFile(name,txt,share){if(A&&A.saveFile){try{A.saveFile(name,txt,!!share);return}catch(e){}}
 const b=new Blob([txt],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);toast(share?'ফাইল নামানো হয়েছে — Drive-এ আপলোড করুন':'ব্যাকআপ ফাইল সেভ হয়েছে')}
function restore(txt){try{const d=JSON.parse(txt);if(d.app!=='EnglishBanglaDictionary')throw 0;BM=d.bm||[];HI=d.hi||[];UD=d.ud||{};Object.assign(ST,d.st||{});saveBM();saveHI();saveUD();saveST();applyST();toast('পুনরুদ্ধার সম্পন্ন');nav({t:'home'})}catch(e){toast('ফাইলটি সঠিক ব্যাকআপ নয়')}}
window.onAndroidFile=restore;
$('#fileRestore').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>restore(r.result);r.readAsText(f);e.target.value=''};
const ACT={
 pron:pronModal,
 sys(){if(A&&A.openSettings)A.openSettings();else toast('ফোনের Settings → Apps থেকে দেখুন')},
 bk(){saveFile('EnglishBanglaDictionary-backup.json',backupData(),false)},
 bkd(){if(A&&A.saveFile)saveFile('EnglishBanglaDictionary-backup.json',backupData(),true);else saveFile('EnglishBanglaDictionary-backup.json',backupData(),true)},
 rs(){if(A&&A.pickFile)A.pickFile();else $('#fileRestore').click()},
 rsd(){ACT.rs();toast('ফাইল বাছাইয়ের মেনু থেকে Google Drive বেছে নিন')},
 mail(){const u='mailto:?subject='+encodeURIComponent('English & Bangla Dictionary feedback');if(A&&A.openUrl)A.openUrl(u);else location.href=u},
 rate(){modal('<h2>Rate the dictionary</h2><p>অ্যাপটি এখনো Play Store-এ নেই, তাই সরাসরি রেটিং দেওয়া যাচ্ছে না। ভালো লাগলে বন্ধুদের শেয়ার করুন! 😊</p><button class="btn" data-close="1">ঠিক আছে</button>')},
 share(){const t='English & Bangla Dictionary — অফলাইন ইংরেজি-বাংলা অভিধান, উচ্চারণ ও গ্রামারসহ।';if(A&&A.share)A.share(t);else if(navigator.share)navigator.share({text:t}).catch(()=>{});else toast('শেয়ার সাপোর্ট নেই')},
 clearAll(){BM=[];HI=[];saveBM();saveHI();toast('মুছে ফেলা হয়েছে')}};
function goTo(d){openD(false);$('#menu').hidden=true;if(d.startsWith('act:'))return ACT[d.slice(4)]();nav({t:'page',p:d})}

/* ---------- voice + OCR ---------- */
window.onAndroidSpeech=t=>{$('#mic').classList.remove('on');if(t){$('#q').value=t;$('#q').dispatchEvent(new Event('input'));submit()}};
$('#mic').onclick=()=>{const lang=mode==='E'?'en-US':'bn-BD';
 if(A&&A.listen){$('#mic').classList.add('on');A.listen(lang);return}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return toast('এই ডিভাইসে ভয়েস ইনপুট সাপোর্ট নেই');
 const r=new SR();r.lang=lang;$('#mic').classList.add('on');r.onresult=e=>window.onAndroidSpeech(e.results[0][0].transcript);r.onerror=()=>{$('#mic').classList.remove('on');toast('শুনতে পাইনি')};r.onend=()=>$('#mic').classList.remove('on');r.start()};
let tess;const loadScript=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=no;document.head.appendChild(e)});
$('#cam').onclick=()=>$('#fileOcr').click();
$('#fileOcr').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;toast('ছবি থেকে লেখা পড়া হচ্ছে… (একটু সময় লাগবে)');
 try{if(!window.Tesseract)await loadScript('lib/ocr/tesseract.min.js');const lang=mode==='E'?'eng':'ben';
  const w=await Tesseract.createWorker(lang,1,{workerPath:'lib/ocr/worker.min.js',corePath:'lib/ocr/',langPath:'lib/ocr/',gzip:true,workerBlobURL:false});
  const r=await w.recognize(f);await w.terminate();const t=(r.data.text||'').replace(/\s+/g,' ').trim();if(!t)return toast('কোনো লেখা পাওয়া যায়নি');
  $('#q').value=t.slice(0,200);$('#clr').hidden=false;toast('লেখা পাওয়া গেছে');submit()}catch(err){toast('OCR কাজ করেনি: '+(err&&err.message||'ত্রুটি'))}};

/* ---------- global events ---------- */
document.addEventListener('click',e=>{const t=e.target;let n;
 if(n=t.closest('[data-say]')){e.stopPropagation();say(n.dataset.say);return}
 if(n=t.closest('[data-bm]')){e.stopPropagation();addBM(n.dataset.bm);return}
 if(n=t.closest('[data-rmbm]')){e.stopPropagation();BM=BM.filter(x=>x!==n.dataset.rmbm);saveBM();PAGES.bookmarks();return}
 if(n=t.closest('[data-rmud]')){delete UD[n.dataset.rmud];saveUD();PAGES.words();return}
 if(n=t.closest('[data-edit]')){const k=n.dataset.edit;PAGES.words();$('#uw').value=k;$('#un').value=(UD[k].n||[]).join(', ');$('#ub').value=UD[k].b||'';return}
 if(n=t.closest('[data-online]')){e.stopPropagation();online(n.dataset.online);return}
 if(n=t.closest('[data-ai-search]')){e.stopPropagation();askGemini(n.dataset.aiSearch);return}
 if(n=t.closest('[data-add]')){nav({t:'page',p:'words'});setTimeout(()=>{$('#uw').value=n.dataset.add},50);return}
 if(n=t.closest('[data-d]')){goTo(n.dataset.d);return}
 if(n=t.closest('[data-go]')){const g=n.dataset.go;if(g==='home')nav({t:'home'});else nav({t:'page',p:g});return}
 if(n=t.closest('[data-pc]')){PAGES.phrases({c:n.dataset.pc});return}
 if(n=t.closest('[data-gt]')){nav({t:'page',p:'gtopic',i:+n.dataset.gt});return}
 if(n=t.closest('[data-gp]')){nav({t:'page',p:'gpractice',i:+n.dataset.gp});return}
 if(n=t.closest('[data-game]')){game(n.dataset.game);return}
 if(n=t.closest('[data-act]')){ACT[n.dataset.act]();return}
 if(n=t.closest('#main [data-q]')){const q=n.dataset.q;nav({t:'q',q});return}
});
function addBM(w){w=w||curWord;if(!w)return toast('আগে একটি শব্দ খুঁজুন');if(BM.includes(w)){toast('আগেই বুকমার্ক করা আছে');return}BM.unshift(w);saveBM();toast('বুকমার্কে যোগ হয়েছে')}
$('#tBm').onclick=()=>addBM();
$('#tSpeak').onclick=()=>{const w=curWord||$('#q').value.trim();if(w)say(w);else toast('আগে একটি শব্দ খুঁজুন')};
$('#tBack').onclick=()=>{if(ix>0){ix--;nav(stack[ix],false)}};$('#tFwd').onclick=()=>{if(ix<stack.length-1){ix++;nav(stack[ix],false)}};
$('#tClose').onclick=()=>{$('#q').value='';$('#clr').hidden=true;hideSugg();nav({t:'home'})};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){openD(false);$('#modal').hidden=true}});
window.androidBack=()=>{if($('#drawer').classList.contains('open')){openD(false);return true}if(!$('#modal').hidden){$('#modal').hidden=true;return true}if(ix>0){ix--;nav(stack[ix],false);return true}return false};

nav({t:'home'},false);updTools();
setTimeout(()=>$('#splash').classList.add('off'),900);
window.__ebd={lookupBn,lookupEn,bnBest};
})();
