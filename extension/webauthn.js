// concealer — passkeys, page side (MAIN world, document_start, top frame).
// Wraps navigator.credentials.create/get for publicKey requests and hands them to concealer's
// isolated bridge (pkbridge.js) over window.postMessage. The bridge shows concealer's own sheet;
// the private key never comes here: the extension worker signs and only the WebAuthn response
// (public data + signature) is passed back. "Use browser / device" falls through to Chrome's own.
(() => {
  const C = navigator.credentials;
  if (!C || !window.PublicKeyCredential || window.__cerPk) return;
  window.__cerPk = 1;
  const nCreate = C.create.bind(C), nGet = C.get.bind(C);
  const bytes = b => b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  const b64u = b => btoa(String.fromCharCode(...bytes(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)).buffer;
  const post = m => window.postMessage(Object.assign({ __cer: "" }, m), location.origin);
  const pending = new Map();
  window.addEventListener("message", e => {
    if (e.source !== window || !e.data || e.data.__cer !== "pk-res") return;
    const f = pending.get(e.data.id); if (f) { pending.delete(e.data.id); f(e.data); }
  });
  const newId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  function ask(msg, id, signal) {
    return new Promise((res, rej) => {
      pending.set(id, res);
      if (signal) signal.addEventListener("abort", () => { pending.delete(id); post({ __cer: "pk-done", id }); rej(signal.reason || new DOMException("aborted", "AbortError")); });
      post(Object.assign({ __cer: "pk-req", id }, msg));
    });
  }
  const fail = r => new DOMException(r.message || "The operation either timed out or was not allowed.", r.error);

  // A response object that passes the usual checks (instanceof, toJSON, getPublicKey, …).
  function mkCred(c, create) {
    const ext = c.ext || {};
    const json = create
      ? { clientDataJSON: c.clientDataJSON, attestationObject: c.attestationObject, authenticatorData: c.authenticatorData,
          publicKey: c.publicKey, publicKeyAlgorithm: -7, transports: ["hybrid", "internal"] }
      : { clientDataJSON: c.clientDataJSON, authenticatorData: c.authenticatorData, signature: c.signature, userHandle: c.userHandle || null };
    const resp = create
      ? { clientDataJSON: unb(c.clientDataJSON), attestationObject: unb(c.attestationObject),
          getTransports: () => ["hybrid", "internal"], getAuthenticatorData: () => unb(c.authenticatorData),
          getPublicKey: () => unb(c.publicKey), getPublicKeyAlgorithm: () => -7, toJSON: () => json }
      : { clientDataJSON: unb(c.clientDataJSON), authenticatorData: unb(c.authenticatorData), signature: unb(c.signature),
          userHandle: c.userHandle ? unb(c.userHandle) : null, toJSON: () => json };
    Object.setPrototypeOf(resp, (create ? AuthenticatorAttestationResponse : AuthenticatorAssertionResponse).prototype);
    const cred = { id: c.id, rawId: unb(c.id), type: "public-key", authenticatorAttachment: "platform", response: resp,
      getClientExtensionResults: () => ext,
      toJSON: () => ({ id: c.id, rawId: c.id, type: "public-key", authenticatorAttachment: "platform", clientExtensionResults: ext, response: json }) };
    Object.setPrototypeOf(cred, PublicKeyCredential.prototype);
    return cred;
  }

  C.create = function (o) {
    const pk = o && o.publicKey;
    if (!pk) return nCreate(o);
    let msg;
    try {
      msg = { op: "create", pk: { rp: { id: pk.rp && pk.rp.id, name: pk.rp && pk.rp.name },
        user: { id: b64u(pk.user.id), name: pk.user.name || "", displayName: pk.user.displayName || "" },
        challenge: b64u(pk.challenge), algs: (pk.pubKeyCredParams || []).map(p => p.alg),
        exclude: (pk.excludeCredentials || []).map(c => b64u(c.id)), credProps: !!(pk.extensions && pk.extensions.credProps) } };
    } catch (e) { return nCreate(o); }   // something unusual: Chrome's own handling decides
    return ask(msg, newId(), o.signal).then(r => {
      if (r.native) return nCreate(o);
      if (r.error) throw fail(r);
      return mkCred(r.cred, true);
    });
  };

  C.get = function (o) {
    const pk = o && o.publicKey;
    if (!pk) return nGet(o);
    let msg;
    try {
      msg = { op: "get", conditional: o.mediation === "conditional",
        pk: { rpId: pk.rpId || location.hostname, challenge: b64u(pk.challenge), allow: (pk.allowCredentials || []).map(c => b64u(c.id)) } };
    } catch (e) { return nGet(o); }
    const id = newId();
    if (!msg.conditional) return ask(msg, id, o.signal).then(r => {
      if (r.native) return nGet(o);
      if (r.error) throw fail(r);
      return mkCred(r.cred, false);
    });
    // Conditional (autofill-style) request: Chrome's own suggestions stay live; concealer shows a
    // small chip beside them, and whichever the user picks first answers the page.
    const ac = new AbortController();
    if (o.signal) o.signal.addEventListener("abort", () => ac.abort(o.signal.reason));
    let mine = false;
    return new Promise((res, rej) => {
      nGet(Object.assign({}, o, { signal: ac.signal })).then(
        v => { if (!mine) { post({ __cer: "pk-done", id }); res(v); } },
        e => { if (!mine) { post({ __cer: "pk-done", id }); rej(e); } });
      ask(msg, id, o.signal).then(r => {
        if (!r.cred) return;
        mine = true; ac.abort(); res(mkCred(r.cred, false));
      }, () => {});
    });
  };
})();
