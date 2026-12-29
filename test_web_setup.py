#!/usr/bin/env python3
"""Self-check for the first-run setup in the browser (/api/setup), through the LAN gateway. Uses a temp vault.
Run: python3 test_web_setup.py"""
import json, os, socket, subprocess, sys, tempfile, time, urllib.error, urllib.request

CER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "concealer")
PW = "DUMMY-master-1"

def port():
    with socket.socket() as s: s.bind(("127.0.0.1", 0)); return s.getsockname()[1]

def call(base, path, body=None, **headers):
    r = urllib.request.Request(base + path, data=None if body is None else json.dumps(body).encode(), headers=headers)
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r, timeout=120) as x: return x.status, json.loads(x.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"{}")

def gateway(home, on):
    """This checkout's web server and LAN gateway (started here, so an installed concealer is not picked up)."""
    env = {k: v for k, v in os.environ.items() if not k.startswith("CONCEALER_")}
    env.update(CONCEALER_HOME=home, CONCEALER_NO_OPEN="1", **({"CONCEALER_WEB_SETUP": "1"} if on else {}))
    web, lan = port(), port(); ps = []
    for args, p in ((["web", str(web)], web), (["lan", str(lan), str(web)], lan)):
        ps.append(subprocess.Popen([sys.executable, CER, *args], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
        for _ in range(60):
            try:
                if call(f"http://127.0.0.1:{p}", "/api/session")[0] == 200: break
            except OSError: pass
            time.sleep(0.25)
        else: raise SystemExit(f"{args[0]} did not start")
    return ps, f"http://127.0.0.1:{lan}"

def stop(ps):
    for p in reversed(ps): p.terminate(); p.wait(10)

def test_setup_on():
    home = tempfile.mkdtemp(); ps, base = gateway(home, True)
    try:
        assert call(base, "/api/session")[1]["setup"] is True
        assert call(base, "/api/setup", {"pw": "short"})[0] == 400
        assert call(base, "/api/setup", {"pw": PW}, Host="evil.example")[0] == 403, "DNS rebinding must not reach setup"
        assert call(base, "/api/setup", {"pw": PW}, Origin="http://evil.example")[0] == 403, "another site must not reach setup"
        st, d = call(base, "/api/setup", {"pw": PW}, Origin=base)
        assert st == 200 and len(d["codes"]) == 8, (st, list(d))
        assert call(base, "/api/setup", {"pw": "DUMMY-master-2"})[0] == 409, "an existing vault must never be replaced"
        assert call(base, "/api/session")[1]["setup"] is False
        assert call(base, "/api/unlock", {"pw": "DUMMY-master-2"})[0] == 403
        assert call(base, "/api/unlock", {"pw": PW})[0] == 200
        assert not os.path.exists(os.path.join(home, "keys", "age-key.txt")), "no plaintext key may stay on disk"
    finally: stop(ps)

def test_setup_off():
    ps, base = gateway(tempfile.mkdtemp(), False)
    try: assert call(base, "/api/setup", {"pw": PW})[0] == 403, "over the LAN setup is opt-in"
    finally: stop(ps)

if __name__ == "__main__":
    test_setup_on(); test_setup_off(); print("ok")
