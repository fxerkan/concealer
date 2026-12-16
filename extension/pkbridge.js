// concealer — passkeys, extension side of the page (isolated world, document_start, top frame).
// Takes the page's WebAuthn request from webauthn.js and shows concealer's sheet in a closed
// shadow root (the page can neither read nor click it: every button checks isTrusted). The
// worker checks the rp against the tab's real origin, talks to the vault and signs.
(() => {
  if (window.top !== window) return;
  const IS_VAULT = /^(127\.0\.0\.1|localhost|concealer\.localhost)$/.test(location.hostname) && ["8787", "18787"].includes(location.port);
  if (IS_VAULT) return;
  const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; };
  const reply = (id, m) => window.postMessage(Object.assign({ __cer: "pk-res", id }, m), location.origin);
  const sw = m => chrome.runtime.sendMessage(m).catch(() => null);
  let cur = null;   // {id, msg, host, timer}
  function close() { if (cur && cur.host) cur.host.remove(); cur = null; }
  function finish(m) { if (!cur) return; const id = cur.id; close(); reply(id, m); }

  function btn(label, primary, fn) {
    const b = el("button", "all:unset;cursor:pointer;border-radius:8px;padding:8px 13px;font:600 12.5px system-ui;" +
      (primary ? "background:#ff4d4d;color:#0a0b0d" : "border:1px solid #2a2f38;color:#e8e8e6"), label);
    b.addEventListener("click", e => { if (e.isTrusted) fn(); });
    return b;
  }
  function sheet(title, sub) {
    if (cur.host) cur.host.remove();
    const host = el("div", "position:fixed;top:14px;right:14px;z-index:2147483647"); cur.host = host;
    const root = host.attachShadow({ mode: "closed" });
    const box = el("div", "background:#101216;color:#e8e8e6;border:1px solid #ff4d4d;border-radius:12px;padding:12px;width:340px;" +
      "max-height:calc(100vh - 28px);overflow:auto;box-sizing:border-box;font:12.5px/1.45 -apple-system,system-ui,sans-serif;box-shadow:0 14px 44px rgba(0,0,0,.55)");
    const head = el("div", "display:flex;align-items:center;gap:7px;font-weight:700;font-size:13px;margin-bottom:4px");
    const logo = el("img", "width:16px;height:16px"); logo.src = chrome.runtime.getURL("icons/icon48.png"); logo.alt = "";
    const x = btn("×", false, () => finish({ error: "NotAllowedError" })); x.style.cssText = "all:unset;cursor:pointer;color:#8a909b;padding:0 4px;font-size:15px";
    head.append(logo, el("span", "flex:1", title), x);
    box.append(head, el("div", "color:#8a909b;margin-bottom:10px;word-break:break-word", sub));
    root.appendChild(box); document.documentElement.appendChild(host);
    return box;
  }
  function unlockFrame(box) {
    box.appendChild(el("div", "color:#8a909b;margin-bottom:5px", "🔒 concealer is locked"));
    const fr = el("iframe", "display:block;width:100%;height:36px;border:0;margin-bottom:10px;background:#101216");
    fr.src = chrome.runtime.getURL("unlock.html") + "?focus=1";
    fr.addEventListener("load", () => fr.focus());
    box.appendChild(fr);
  }
  const actions = box => { const a = el("div", "display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;margin-top:4px"); box.appendChild(a); return a; };
  const rp = m => m.op === "create" ? (m.pk.rp.id || location.hostname) : m.pk.rpId;

  async function begin() {
    const m = cur.msg, st = await sw({ type: "pk-begin", op: m.op, pk: m.pk });
    if (!cur || cur.msg !== m) return;
    if (!st || st.native) return finish({ native: true });
    if (st.error) return finish(st);
    if (m.op === "create") return createSheet(st);
    return m.conditional ? chip(st) : getSheet(st);
  }

  function createSheet(st) {
    const m = cur.msg, who = m.pk.user.name || m.pk.user.displayName;
    const box = sheet("Save a passkey in concealer?", (m.pk.rp.name || rp(m)) + (who ? " · " + who : ""));
    if (st.locked) unlockFrame(box);
    const a = actions(box);
    const save = btn("Save in concealer", true, async () => {
      save.textContent = "Saving…";
      const r = await sw({ type: "pk-create", pk: m.pk });
      finish(r && r.cred ? r : { error: (r && r.error) || "NotAllowedError", message: r && r.message });
    });
    if (st.locked) { save.style.opacity = ".45"; save.style.pointerEvents = "none"; }
    a.append(btn("Use browser / device", false, () => finish({ native: true })), save);
  }

  function list(box, rows, pick) {
    const wrap = el("div", "border:1px solid #2a2f38;border-radius:9px;overflow:hidden;margin-bottom:8px");
    rows.forEach((r, i) => {
      const b = el("button", "all:unset;box-sizing:border-box;display:flex;gap:8px;align-items:baseline;width:100%;cursor:pointer;padding:8px 10px;" +
        "background:" + (i % 2 ? "#14171c" : "#1b1f26"));
      b.append(el("span", "color:#f5b301", r.fav ? "★" : "🔑"), el("b", "white-space:nowrap;overflow:hidden;text-overflow:ellipsis", r.username || r.name),
               el("span", "color:#8a909b;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1", r.username ? r.name : ""));
      b.addEventListener("mouseenter", () => b.style.background = "#2a1517");
      b.addEventListener("mouseleave", () => b.style.background = i % 2 ? "#14171c" : "#1b1f26");
      b.addEventListener("click", e => { if (e.isTrusted) pick(r); });
      wrap.appendChild(b);
    });
    box.appendChild(wrap);
    return wrap;
  }
  async function sign(r) {
    const out = await sw({ type: "pk-get", id: r.id, pk: cur.msg.pk });
    finish(out && out.cred ? out : { error: (out && out.error) || "NotAllowedError" });
  }
  function getSheet(st) {
    const box = sheet("Sign in with a passkey", rp(cur.msg));
    if (st.locked) unlockFrame(box);
    else list(box, st.rows, sign);
    actions(box).append(btn("Use browser / device", false, () => finish({ native: true })),
                        btn("Cancel", false, () => finish({ error: "NotAllowedError" })));
  }
  // Conditional request: Chrome's own passkey autofill is still live; this is a quiet extra.
  function chip(st) {
    const box = sheet("concealer passkey", rp(cur.msg));
    box.parentNode.host.style.opacity = ".97";
    if (st.locked) {
      actions(box).append(btn("🔒 Unlock to use it", true, () => { box.lastChild.remove(); unlockFrame(box); }));
      return;
    }
    list(box, st.rows, sign);
  }

  window.addEventListener("message", e => {
    if (e.source !== window || !e.data) return;
    const d = e.data;
    if (d.__cer === "pk-done") { if (cur && cur.id === d.id) close(); return; }
    if (d.__cer !== "pk-req" || !d.pk) return;
    if (cur) finish({ error: "NotAllowedError" });   // a newer request replaces the open one
    cur = { id: d.id, msg: d };
    begin();
  });
  chrome.runtime.onMessage.addListener(m => {
    if (!m || !cur) return;
    if (m.type === "af-unlocked") begin();                                   // unlocked in our frame: show the passkeys
    if (m.type === "af-menu-close") finish(cur.msg.conditional ? { native: true } : { error: "NotAllowedError" });   // Esc in the frame
  });
})();
