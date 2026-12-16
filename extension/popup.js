"use strict";
// concealer popup: ensure the local web server is up (via native host), unlock with the
// master password, then list secrets and copy field values. Token lives in
// chrome.storage.session (memory-only) and is sent as X-Concealer-Token — the SPA's HttpOnly
// cookie can't ride cross-origin fetches from an extension page.
let PORT = 8787;                         // concealer default (manifest host_permissions); another port is a dev instance (optional permission)
const HOST = "com.concealer.host";       // native messaging host
let BASE = `http://127.0.0.1:${PORT}`;

const $ = s => document.querySelector(s);
let TOKEN = null, ROWS = [], _timer = null;
let CLIP_CLEAR = 20;      // clipboard wipe seconds
let EXT_IDLE = 60;        // extension's own auto-lock (shorter than the server's), seconds
let REVEAL_HIDE = 10;     // re-mask a revealed field after N seconds
let IDLE = 0;             // server idle-lock (seconds), from /api/session
let THEME = "dark";       // dark | light | matrix (same palettes as the web UI)

function toast(msg,kind){ const t=$("#toast"); t.textContent=msg; t.className="toast"+(kind?" "+kind:""); t.hidden=false; clearTimeout(t._h); t._h=setTimeout(()=>t.hidden=true,2200); }
// Chrome sizes the popup to content; a position:fixed modal adds none, so on a short (locked)
// page it gets clipped. Grow <body> to the modal's height while it's open, reset on close.
function fitModal(id){ const s=$("#"+id).querySelector(".sheet"); if(s) document.body.style.minHeight=(s.offsetHeight+28)+"px"; }  // offsetHeight forces sync layout
function closeModal(id){ $("#"+id).hidden=true; document.body.style.minHeight=""; }
function show(id){ for(const s of ["setup","unlock","list"]) $("#"+s).hidden = (s!==id);
  if(id==="unlock"){ setTimeout(()=>$("#pw").focus(),0);   // the Touch ID button only when this vault has a passkey
    fetch(BASE+"/api/passkeys/options").then(r=>r.json()).then(o=>{ $("#pkunlock").hidden=!o.length; }).catch(()=>{}); } }
function setStatus(msg,err){ const s=$("#status"); s.textContent=msg||""; s.className="status"+(err?" err":""); }

async function getToken(){ return (await chrome.storage.session.get("tok")).tok || null; }
async function setToken(t){ TOKEN=t; if(t) await chrome.storage.session.set({tok:t}); else await chrome.storage.session.remove("tok"); }
async function getDeadline(){ return (await chrome.storage.session.get("deadline")).deadline || 0; }
async function setDeadline(ms){ if(ms) await chrome.storage.session.set({deadline:ms}); else await chrome.storage.session.remove("deadline"); }
async function loadPrefs(){
  const p=await chrome.storage.local.get(["clip","idle","reveal","theme","port"]);
  if(p.port){ PORT=p.port; BASE=`http://127.0.0.1:${PORT}`; }
  CLIP_CLEAR = p.clip==null?20:p.clip;
  EXT_IDLE   = p.idle==null?60:p.idle;
  REVEAL_HIDE= p.reveal==null?10:p.reveal;
  applyTheme(p.theme||"dark");
}
function applyTheme(name){
  THEME=name;
  if(name==="dark") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme",name);
  for(const n of ["dark","light","matrix"]){ const b=$("#th_"+n); if(b) b.classList.toggle("active", n===name); }
}
async function setTheme(name){ applyTheme(name); await chrome.storage.local.set({theme:name}); }
function effIdle(){ return Math.min(EXT_IDLE, IDLE||EXT_IDLE); }   // never exceed the server's idle

function api(path, opts={}){
  const h = Object.assign({"X-Concealer-Client":"ext"}, opts.headers||{});
  if(TOKEN) h["X-Concealer-Token"]=TOKEN;
  return fetch(BASE+path, Object.assign({}, opts, {headers:h}));
}

// ---- auto-lock countdown (extension's own, capped at the server's remaining) ----
function stopTimer(){ if(_timer){ clearInterval(_timer); _timer=null; } const el=$("#timer"); el.hidden=true; el.classList.remove("warn"); }
function startTimer(remaining){
  stopTimer();
  const deadline = Date.now() + Math.max(0,remaining)*1000;
  const el=$("#timer");
  const tick=()=>{
    const rem=Math.round((deadline-Date.now())/1000);
    if(rem<=0){ stopTimer(); autoLock(); return; }
    const m=String(Math.floor(rem/60)).padStart(2,"0"), s=String(rem%60).padStart(2,"0");
    el.textContent=`auto-lock ${m}:${s}`; el.hidden=false;
    el.classList.toggle("warn", rem<=10);   // blink red near the end
  };
  tick(); _timer=setInterval(tick,1000);
}

// ---- native host / server bring-up ----
function ensureServer(){
  // dev instance (⚙ App port): started by hand (./dev.sh); the installed helper must never start or replace it
  if(PORT!==8787) return sessionUp().then(s=>s?{ok:true,running:true}:{ok:false,err:`nothing on port ${PORT} — start it with ./dev.sh`});
  return new Promise(res=>{
    try{
      chrome.runtime.sendNativeMessage(HOST, {cmd:"ensure", port:PORT}, resp=>{
        if(chrome.runtime.lastError) return res({ok:false, err:chrome.runtime.lastError.message});
        res(resp||{ok:false, err:"no response from native host"});
      });
    }catch(e){ res({ok:false, err:String(e)}); }
  });
}
async function sessionUp(){
  try{ const r=await api("/api/session"); if(!r.ok) return null; return await r.json(); }
  catch(e){ return null; }
}

async function boot(){
  setStatus("checking server…");
  await loadPrefs();
  TOKEN = await getToken();
  // Fast path: server already up → skip the native-host round-trip (a process spawn per open).
  let s = await sessionUp(), hostBroken = false, ens = {};
  if(!s || s.version!==chrome.runtime.getManifest().version){
    ens = await ensureServer();   // starts it, or replaces a server left over from an older install
    // Any native-host failure has the same fix: re-run the setup command. Besides "not
    // registered", an upgrade can leave a launcher pointing at the removed old install —
    // Chrome then reports "Native host has exited", which is not a server problem.
    hostBroken = ens.ok===false;
    s = await sessionUp();
    if(!s && !hostBroken){   // host is (probably) starting the server → poll briefly while it binds
      for(let i=0;i<50 && !s;i++){ await new Promise(r=>setTimeout(r,100)); s=await sessionUp(); }
    }
  }
  if(!s){
    if(hostBroken){ show("setup"); setStatus(ens.err||"", true); }   // → the `cer chrome-extension` card
    else setStatus("Couldn't reach the concealer server (no connection).", true);
    return;
  }
  setStatus(""); IDLE = s.idle||0;
  const extVer = chrome.runtime.getManifest().version, w=$("#verwarn");
  if(s.version && s.version!==extVer){
    const a=s.version.split(".").map(Number), b=extVer.split(".").map(Number);
    const i=[0,1,2].find(k=>(a[k]||0)!==(b[k]||0));
    w.textContent = (a[i]||0)>(b[i]||0)   // app newer → the extension is the one behind
      ? `Version mismatch: extension v${extVer}, app v${s.version}. Update the extension (chrome://extensions → Update) so both match.`
      : `Version mismatch: extension v${extVer}, app v${s.version}. Update concealer (brew/scoop/pip) so both match.`;
    w.hidden=false;
  } else w.hidden=true;
  if(s.unlocked){
    const dl=await getDeadline();
    // The vault is still open on the app side: a popup countdown that ran out while the popup was
    // closed must not lock it (that re-prompted the page menu for the master password). Start a
    // fresh popup countdown instead; the app's own idle-lock still applies.
    let extRem = dl ? (dl-Date.now())/1000 : effIdle();
    if(extRem<=0){ extRem=effIdle(); await setDeadline(Date.now()+extRem*1000); }
    const rem = Math.min(extRem, s.remaining||effIdle());
    if(rem<=0){ await autoLock(); return; }
    $("#lock").hidden=false; startTimer(rem); await loadSecrets();
  } else { await setToken(null); await setDeadline(0); lockUI(); }   // purge any stale token
}

async function unlock(){
  const pw = $("#pw").value; if(!pw) return;
  $("#unlockbtn").disabled=true; setStatus("unlocking…");
  try{
    const r = await api("/api/unlock", {method:"POST", body:JSON.stringify({pw})});
    const j = await r.json();
    if(j.ok){ await setToken(j.tok); $("#pw").value=""; setStatus("");
      const rem=effIdle(); await setDeadline(Date.now()+rem*1000);
      $("#lock").hidden=false; startTimer(rem); await loadSecrets();
      if(j.saved_while_locked) toast(`✓ ${j.saved_while_locked} sign-in(s) saved while locked were added`,"ok"); }
    else { setStatus("wrong password", true); }
  }catch(e){ setStatus("connection error", true); }
  finally{ $("#unlockbtn").disabled=false; }
}

async function loadSecrets(){
  setStatus("loading…");
  try{
    const r = await api("/api/secrets");
    if(r.status===401){ await setToken(null); await setDeadline(0); lockUI(); return; }
    ROWS = await r.json();
    setStatus(""); show("list"); render(""); stopAfLockPoll(); startAfPoll(); refreshFillBtn(); $("#search").focus();
    chrome.runtime.sendMessage({type:"concealer-poll"}).catch(()=>{});   // token now present → drive on-page banners immediately
  }catch(e){ setStatus("couldn't load secrets", true); }
}

// ---- Secure Agentic Autofill: pending-request approval, right in the popup ----
let _afPoll=null;
function startAfPoll(){ stopAfPoll(); _afPoll=setInterval(renderAutofill, 3000); renderAutofill(); }
function stopAfPoll(){ if(_afPoll){ clearInterval(_afPoll); _afPoll=null; } }
async function renderAutofill(){
  const box=$("#af"); if(!box) return;
  let pend=[];
  try{ const r=await api("/api/autofill/pending"); if(!r.ok){ box.hidden=true; box.textContent=""; return; } pend=await r.json(); }
  catch(e){ return; }
  if(!Array.isArray(pend)||!pend.length){ box.hidden=true; box.textContent=""; return; }
  box.textContent=""; box.hidden=false;
  for(const j of pend){
    const ok = j.match==="ok";
    const card=document.createElement("div"); card.className="afcard"+(ok?"":" warn");
    const h=document.createElement("div"); h.className="afh"; h.textContent="🔐 Sign-in request";
    const d=document.createElement("div"); d.className="afd";
    d.append(mk("b",`${j.agent}`), txt(" wants to sign in to "), mk("b",`${j.domain}`));
    const s=document.createElement("div"); s.className="afs";
    if(ok){ s.append(txt("Using "), mk("b",j.secret_name), txt(j.username?` (${j.username})`:"")); }
    else if(j.match==="nomatch"){ s.textContent="⚠ No secret matches this domain."; }
    else if((j.match||"").startsWith("mismatch:")){ s.textContent="⚠ Domain doesn't match the secret ("+j.match.slice(9)+")."; }
    const acts=document.createElement("div"); acts.className="afacts";
    if(ok){
      acts.append(afBtn("Approve once","primary",()=>afDecide(j.id,"approve","once")),
                  afBtn("This task","",()=>afDecide(j.id,"approve","task")),
                  afBtn("Deny","danger",()=>afDecide(j.id,"deny")));
    } else {
      acts.append(afBtn("Dismiss","danger",()=>afDecide(j.id,"deny")));
    }
    card.append(h,d,s,acts); box.appendChild(card);
  }
}
// Locked-screen hint: even before unlocking, tell the user a request is waiting (uses the
// locked-safe /notify endpoint — count only, no vault data).
let _afLockPoll=null;
function startAfLockPoll(){ stopAfLockPoll(); _afLockPoll=setInterval(afLockedHint,3000); afLockedHint(); }
function stopAfLockPoll(){ if(_afLockPoll){ clearInterval(_afLockPoll); _afLockPoll=null; } }
async function afLockedHint(){
  const box=$("#aflock"); if(!box) return;
  let n; try{ const r=await fetch(BASE+"/api/autofill/notify"); n=r.ok?await r.json():null; }catch(e){ n=null; }
  if(!n||!n.count){ box.hidden=true; box.textContent=""; return; }
  box.hidden=false; box.className="aflock";
  box.textContent=`🔐 ${n.count} sign-in request${n.count>1?"s":""} waiting — unlock to review.`;
}
function mk(tag,t){ const e=document.createElement(tag); e.textContent=t; return e; }
function txt(t){ return document.createTextNode(t); }
function afBtn(label,cls,fn){ const b=document.createElement("button"); b.textContent=label; b.className="afbtn "+cls; b.onclick=fn; return b; }
async function afDecide(job,action,scope){
  try{
    if(action==="approve") await api("/api/autofill/approve",{method:"POST",body:JSON.stringify({job,scope})});
    else await api("/api/autofill/deny",{method:"POST",body:JSON.stringify({job})});
    toast(action==="deny"?"denied":"✓ approved", action==="deny"?"":"ok");
    chrome.runtime.sendMessage({type:"concealer-poll"}).catch(()=>{});   // nudge the worker to fill now
  }catch(e){}
  renderAutofill();
}

// ---- "Fill this page": user-initiated autofill of the active tab's login form ----
// The popup is the human owner's surface (like the web UI), so no agent/approval handshake —
// the user clicked it. We match a website/login secret to the tab's domain, reveal its fields,
// and hand them to the content script (value goes popup→content script→DOM, never off-box).
const SUFFIX = new Set(["com.tr", "net.tr", "org.tr", "gen.tr", "web.tr", "gov.tr", "edu.tr", "k12.tr", "av.tr", "bel.tr", "co.uk", "org.uk", "ac.uk", "com.au", "co.jp", "com.br", "co.nz", "co.za", "com.cn", "herokuapp.com", "github.io", "vercel.app", "netlify.app", "pages.dev", "workers.dev", "web.app", "firebaseapp.com", "azurewebsites.net", "cloudfront.net", "appspot.com", "onrender.com", "fly.dev", "ngrok.io", "ngrok-free.app", "blogspot.com", "s3.amazonaws.com"]);   // same list as the app's _AF_SUFFIX
function regDom(host) {         // eTLD+1, mirrors the app's registrable_domain()
  const p = (host || "").toLowerCase().split(".").filter(Boolean);
  if (p.length < 2) return host || "";
  const n = SUFFIX.has(p.slice(-3).join(".")) ? 4 : SUFFIX.has(p.slice(-2).join(".")) ? 3 : 2;
  return p.slice(-n).join(".");
}
function hostOf(u){ try{ return new URL(u).hostname; }catch(e){ return ""; } }
async function activeTab(){ try{ const [t]=await chrome.tabs.query({active:true,currentWindow:true}); return t; }catch(e){ return null; } }
async function refreshFillBtn(){
  const box=$("#fillpage"); if(!box) return; box.hidden=true; box.textContent="";
  const t=await activeTab(); if(!t||!/^https?:/.test(t.url||"")) return;
  let r; try{ r=await api("/api/autofill/match?url="+encodeURIComponent(t.url)); }catch(e){ return; }
  if(!r.ok) return; const rows=await r.json(); if(!rows.length) return;
  const last=(await chrome.storage.local.get("last:"+regDom(hostOf(t.url))))["last:"+regDom(hostOf(t.url))];
  rows.sort((a,b)=>(b.fav-a.fav)||((b.id===last)-(a.id===last)));   // ★ first, then the last one used here (stable: server rank)
  for(const c of rows.slice(0,10)){
    const line=document.createElement("div"); line.className="fillrow";
    const btn=document.createElement("button"); btn.className="fillbtn";
    btn.title=[c.username,c.scope].filter(Boolean).join(" · ");
    btn.append(mk("span","⤵"), mk("b",c.name), mk("i",[c.account,c.username].filter(Boolean).join(" · ")));
    btn.onclick=()=>fillThisPage(btn,c.id,t.id);
    line.append(btn, favBtn(c, refreshFillBtn), editBtn(c.id)); box.appendChild(line);
  }
  box.hidden=false;
}
// ★: favourites come first in this list, the page's fill menu and the app's ranking
function favBtn(e, after){
  const b=document.createElement("button"); b.className="ghost ico fav"+(e.fav?" on":"");
  b.textContent=e.fav?"★":"☆"; b.title=e.fav?"Remove from favourites":"Favourite — show first";
  b.onclick=async ev=>{ ev.stopPropagation();
    try{ const r=await api("/api/secret/"+e.id+"/fav",{method:"POST",body:JSON.stringify({fav:!e.fav})});
      if(!r.ok) throw 0; e.fav=(await r.json()).fav;
      const row=ROWS.find(x=>x.id===e.id); if(row) row.fav=e.fav;
      b.textContent=e.fav?"★":"☆"; b.classList.toggle("on",e.fav); if(after) after();
    }catch(err){ toast("couldn't update favourite","warn"); } };
  return b;
}
// ✏️: open this record in the web UI's editor (unlock there if that tab has no session yet)
function editBtn(id){
  const b=document.createElement("button"); b.className="ghost ico"; b.textContent="✏️"; b.title="Edit in web UI";
  b.onclick=async ev=>{ ev.stopPropagation(); await ensureServer(); chrome.tabs.create({url:BASE+"/?edit="+encodeURIComponent(id)}); window.close(); };
  return b;
}
async function fillThisPage(btn,id,tabId){
  btn.disabled=true;
  try{
    const res=await chrome.runtime.sendMessage({type:"af-fill",id,tabId});
    if(res&&res.ok) toast(res.exposed?"filled — ⚠ the password also appeared in another field":res.partial?"✓ filled — the rest follows on the next step":"✓ filled", res.exposed?"warn":"ok");
    else toast("couldn't fill this page"+(res&&res.detail?" ("+res.detail+")":""), "warn");
  }catch(e){ toast("fill failed — reload the page and retry","warn"); }
  finally{ btn.disabled=false; }
}

function scopeText(e){ return [e.project, e.environment].filter(Boolean).join("/"); }
function matches(e,q){
  if(!q) return true; q=q.toLowerCase();
  return [e.name, e.type, e.project, e.environment, e.repo, (e.tags||[]).join(" ")]
    .some(v => (v||"").toLowerCase().includes(q));
}

const RENDER_CAP = 50;   // don't build thousands of DOM nodes on open (felt like a hang) — search narrows it
const TOP_N = 20;        // empty search: the most recently + most often used secrets only
// frecency: uses damped by days since the last use; never-used records sort last (by name)
function frecency(e){
  const ts=e.access&&e.access.ts; if(!ts) return 0;
  return (e.uses||1) / (1 + (Date.now()-Date.parse(ts))/864e5);
}
function render(q){
  const box=$("#rows"); box.textContent="";
  const top = !q;
  const list = top ? ROWS.slice().sort((a,b)=>(b.fav-a.fav)||(frecency(b)-frecency(a))).slice(0,TOP_N)
                   : ROWS.filter(e=>matches(e,q)).sort((a,b)=>b.fav-a.fav);
  if(!list.length){ const d=document.createElement("div"); d.className="empty"; d.textContent="no secrets"; box.appendChild(d); return; }
  const shown = list.slice(0, RENDER_CAP);
  for(const e of shown){
    const fnames=Object.keys(e.fields||{});
    const multi=fnames.length>1;
    const item=document.createElement("div"); item.className="item";
    const row=document.createElement("div"); row.className="row";
    row.title=multi?"click to show fields":"click to copy value";
    const nm=document.createElement("div"); nm.className="nm"; nm.textContent=e.name;
    const sc=document.createElement("div"); sc.className="sc"; sc.textContent=scopeText(e);
    const cp=document.createElement("div"); cp.className="cp"; cp.textContent=multi?"▸":"⧉";
    const fav=favBtn(e, null), ed=editBtn(e.id);
    row.append(nm,sc,fav,ed,cp);
    const panel=document.createElement("div"); panel.className="fields"; panel.hidden=true;
    row.onclick=()=>{
      if(!multi){ copyField(e, fnames[0]||"", cp, "⧉"); return; }
      if(panel.hidden){
        if(!panel.dataset.built){ buildFields(e,panel); panel.dataset.built="1"; }
        panel.hidden=false; cp.textContent="▾"; row.classList.add("open");
      } else { panel.hidden=true; cp.textContent="▸"; row.classList.remove("open"); }
    };
    item.append(row,panel); box.appendChild(item);
  }
  if(top && ROWS.length > list.length){
    const d=document.createElement("div"); d.className="empty";
    d.textContent=`${list.length} most used of ${ROWS.length} — type to search all`;
    box.appendChild(d);
  } else if(list.length > shown.length){
    const d=document.createElement("div"); d.className="empty";
    d.textContent=`showing ${shown.length} of ${list.length} — type to filter`;
    box.appendChild(d);
  }
}

// one child row per field: name + value (non-secret shown, secret masked) + copy (+ reveal for secret)
function buildFields(e,panel){
  for(const [fname,f] of Object.entries(e.fields||{})){
    const fr=document.createElement("div"); fr.className="frow";
    const fn=document.createElement("div"); fn.className="fn"; fn.textContent=fname; fn.title=fname;
    const fv=document.createElement("div"); fv.className="fv"; fv.textContent = f.secret ? "••••••••" : (f.value ?? "");
    fr.append(fn,fv);
    if(f.secret){
      const eye=document.createElement("button"); eye.className="ghost ico"; eye.textContent="👁"; eye.title="reveal";
      eye.onclick=ev=>{ ev.stopPropagation(); revealField(e,fname,fv,eye); };
      fr.append(eye);
    }
    const cp=document.createElement("button"); cp.className="ghost ico"; cp.textContent="📋"; cp.title="copy";
    cp.onclick=ev=>{ ev.stopPropagation(); copyField(e,fname,cp,"📋"); };
    fr.append(cp);
    panel.appendChild(fr);
  }
}

async function fieldValue(e,fname){
  const f=(e.fields||{})[fname]||{};
  if(!f.secret) return f.value ?? "";
  if(!e._revealed){
    const r=await api("/api/secret/"+e.id+"?reveal=1&intent=copy");
    if(r.status===401){ await setToken(null); await setDeadline(0); lockUI(); throw new Error("locked"); }
    e._revealed=(await r.json()).fields||{};
  }
  return e._revealed[fname]?.value ?? "";
}

async function copyField(e,fname,btn,restore){
  try{
    const val=await fieldValue(e,fname);
    if(val===""){ toast("no value to copy","warn"); return; }
    await navigator.clipboard.writeText(val);
    api("/api/copy",{method:"POST",body:JSON.stringify({key:e.name,field:fname})}).catch(()=>{});
    btn.textContent="✓"; btn.classList.add("ok");
    toast(CLIP_CLEAR>0 ? `✓ copied ${fname||"value"} — clears in ${CLIP_CLEAR}s` : `✓ copied ${fname||"value"}`, "ok");
    if(CLIP_CLEAR>0) setTimeout(()=>navigator.clipboard.writeText("").catch(()=>{}), CLIP_CLEAR*1000);
    setTimeout(()=>{ btn.textContent=restore; btn.classList.remove("ok"); }, 2000);
  }catch(err){ if(err.message!=="locked") toast("copy failed","warn"); }
}

async function revealField(e,fname,fvEl,btn){
  try{
    const on=btn.classList.toggle("on");
    clearTimeout(btn._h);
    if(on){
      fvEl.textContent=await fieldValue(e,fname); btn.textContent="🙈";
      if(REVEAL_HIDE>0) btn._h=setTimeout(()=>{ fvEl.textContent="••••••••"; btn.textContent="👁"; btn.classList.remove("on"); }, REVEAL_HIDE*1000);
    } else { fvEl.textContent="••••••••"; btn.textContent="👁"; }
  }catch(err){ if(err.message!=="locked"){ toast("reveal failed","warn"); btn.classList.remove("on"); } }
}

// ---- lock ----
function lockUI(){ stopTimer(); stopAfPoll(); ROWS=[]; $("#lock").hidden=true; show("unlock"); startAfLockPoll(); $("#pw").value=""; $("#pw").focus(); }
async function lock(){ try{ await api("/api/lock",{method:"POST"}); }catch(e){} await setToken(null); await setDeadline(0); lockUI(); setStatus(""); }
async function autoLock(){ try{ await api("/api/lock",{method:"POST"}); }catch(e){} await setToken(null); await setDeadline(0); lockUI(); toast("auto-locked"); }

// ---- open full web UI (works locked — you unlock there) ----
async function openWeb(){ await ensureServer(); chrome.tabs.create({url:BASE}); window.close(); }

// ---- generate password (client-side, crypto; works locked) ----
function genValue(){
  const fmt=$("#g_fmt").value;
  if(fmt==="uuid") return crypto.randomUUID();
  const n=Math.max(1,Math.min(512,parseInt($("#g_len").value)||24));
  if(fmt==="hex"||fmt==="base64url"){
    const b=new Uint8Array(fmt==="hex"?Math.ceil(n/2):n); crypto.getRandomValues(b);
    if(fmt==="hex") return [...b].map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,n);
    return btoa(String.fromCharCode(...b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"").slice(0,n);
  }
  let set=""; if($("#g_lower").checked)set+="abcdefghijklmnopqrstuvwxyz";
  if($("#g_upper").checked)set+="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if($("#g_digit").checked)set+="0123456789";
  if($("#g_sym").checked)set+="!@#$%^&*()-_=+[]{};:,.<>?";
  if(!set)set="abcdefghijklmnopqrstuvwxyz";
  const out=new Uint8Array(n); crypto.getRandomValues(out);
  return [...out].map(x=>set[x%set.length]).join("");   // ponytail: mod-bias negligible at set≤95, len≥16
}
function regen(){ $("#g_out").value=genValue(); }
function genOpts(){ const f=$("#g_fmt").value; $("#g_lenwrap").style.display=(f==="uuid")?"none":""; $("#g_classes").style.display=(f==="password")?"":"none"; }
function openGen(){ $("#genModal").hidden=false; genOpts(); regen(); fitModal("genModal"); }

// ---- settings (works locked) ----
async function openSettings(){
  const maxIdle = IDLE||300;
  $("#s_clip").value=CLIP_CLEAR;
  const si=$("#s_idle"); si.max=maxIdle; si.value=Math.min(EXT_IDLE,maxIdle);
  $("#s_reveal").value=REVEAL_HIDE;
  $("#s_ver").innerHTML=`conceal<span class="ac">er</span> · v${chrome.runtime.getManifest().version}`;
  const info=$("#s_info");
  $("#s_port").value=PORT;
  info.innerHTML=`<div><span>Server auto-lock</span><span>${IDLE?Math.round(IDLE/60)+" min":"—"}</span></div>`;
  $("#s_devcmd").textContent = "cer chrome-extension --add-id " + (chrome.runtime.id||"");
  $("#setModal").hidden=false; fitModal("setModal");
  try{ const s=await (await api("/api/settings")).json(); if(s&&"hardened"in s){ info.innerHTML+=`<div><span>Vault hardened</span><span>${s.hardened?"yes":"no"}</span></div>`; fitModal("setModal"); } }catch(e){}
}
async function saveSettings(){
  let port=parseInt($("#s_port").value); if(isNaN(port)||port<1024||port>65535)port=8787;
  // permissions.request needs the click's user gesture, so it runs before any await
  const perm = port===8787 ? Promise.resolve(true) : chrome.permissions.request({origins:["http://127.0.0.1/*"]}).catch(()=>false);
  const maxIdle=IDLE||300;
  let clip=parseInt($("#s_clip").value); if(isNaN(clip)||clip<0)clip=0; if(clip>600)clip=600;
  let idle=parseInt($("#s_idle").value); if(isNaN(idle)||idle<10)idle=10; if(idle>maxIdle)idle=maxIdle;
  let rev=parseInt($("#s_reveal").value); if(isNaN(rev)||rev<5)rev=5; if(rev>30)rev=30;
  CLIP_CLEAR=clip; EXT_IDLE=idle; REVEAL_HIDE=rev;
  await chrome.storage.local.set({clip,idle,reveal:rev});
  $("#s_clip").value=clip; $("#s_idle").value=idle; $("#s_reveal").value=rev;
  if(TOKEN){ await setDeadline(Date.now()+idle*1000); startTimer(idle); }   // apply new idle immediately
  if(port!==PORT){
    if(!(await perm)){ toast("port not allowed","warn"); return; }
    await chrome.storage.local.set({port}); await setToken(null); await setDeadline(0);   // the token belongs to the other app
    location.reload();
  }
}

// ---- wiring ----
$("#unlockbtn").onclick=unlock;
$("#pkunlock").onclick=()=>{ chrome.runtime.sendMessage({type:"af-passkey"}); window.close(); };
$("#pw").addEventListener("keydown",e=>{ if(e.key==="Enter") unlock(); });
$("#search").addEventListener("input",e=>render(e.target.value));
$("#lock").onclick=lock;
$("#openweb").onclick=openWeb;
$("#brand").onclick=openWeb;
$("#gen").onclick=openGen;
$("#savepage").onclick=async()=>{   // the page's own prompt opens with what is typed there now
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab||!/^https?:/.test(tab.url||"")){ toast("Open a website first","warn"); return; }
  chrome.tabs.sendMessage(tab.id,{type:"af-save-open"},{frameId:0}).then(()=>window.close(),()=>toast("Reload the page, then try again","warn"));
};
$("#genClose").onclick=()=>closeModal("genModal");
$("#genModal").onclick=e=>{ if(e.target.id==="genModal") closeModal("genModal"); };
$("#g_fmt").onchange=()=>{ genOpts(); regen(); };
$("#g_len").oninput=regen;
for(const id of ["g_lower","g_upper","g_digit","g_sym"]) $("#"+id).onchange=regen;
$("#g_regen").onclick=regen;
$("#g_copy").onclick=async()=>{
  const v=$("#g_out").value; if(!v) return;
  await navigator.clipboard.writeText(v);
  toast(CLIP_CLEAR>0?`✓ copied — clears in ${CLIP_CLEAR}s`:"✓ copied","ok");
  if(CLIP_CLEAR>0) setTimeout(()=>navigator.clipboard.writeText("").catch(()=>{}),CLIP_CLEAR*1000);
};
$("#setupcopy").onclick=async()=>{ await navigator.clipboard.writeText($("#setupcmd").textContent); toast("✓ copied command","ok"); };
$("#s_devcopy").onclick=async()=>{ await navigator.clipboard.writeText($("#s_devcmd").textContent); toast("✓ copied command","ok"); };
for(const n of ["dark","light","matrix"]) $("#th_"+n).onclick=()=>setTheme(n);
$("#settings").onclick=openSettings;
$("#setClose").onclick=()=>{ saveSettings(); closeModal("setModal"); };
$("#setModal").onclick=e=>{ if(e.target.id==="setModal"){ saveSettings(); closeModal("setModal"); } };
$("#s_web").onclick=openWeb;
boot();
