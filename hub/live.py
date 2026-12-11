#!/usr/bin/env python3
"""mteam.space live numbers, served from yosef-hub.

Reads Yosef's life.db / index.db read-only every REFRESH seconds and serves one small JSON of
today's aggregates at 127.0.0.1:PORT/live.json. Cloudflare reaches it through the yosef-hub tunnel
(Workers VPC service `dots-live`); the mteam-space Worker caches it at the edge.
Only daily totals leave this box: no names, no message text, no apps, no locations.
"""
import json, os, sqlite3, threading, time, urllib.request
from datetime import datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from zoneinfo import ZoneInfo

PORT = int(os.environ.get("PORT", "8831"))
REFRESH = int(os.environ.get("REFRESH_S", "900"))          # slow on purpose: 15 min
FOLLOW_EVERY = int(os.environ.get("FOLLOW_S", "1800"))     # X followers: 30 min
DATA = os.path.expanduser(os.environ.get("YOSEF_DATA", "~/.local/share/yosef"))
STATE = os.path.expanduser(os.environ.get("STATE", "~/.local/state/dots-live.json"))
TZ = ZoneInfo(os.environ.get("TZ_NAME", "America/New_York"))
HANDLE = "mteamisloading"

def ro(name):
    c = sqlite3.connect(f"file:{DATA}/{name}?mode=ro", uri=True, timeout=10)
    c.execute("pragma query_only=1")
    return c

def load_state():
    try:
        with open(STATE) as f: return json.load(f)
    except Exception: return {}

def save_state(s):
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    tmp = STATE + ".tmp"
    with open(tmp, "w") as f: json.dump(s, f)
    os.replace(tmp, STATE)

def followers():
    req = urllib.request.Request(f"https://api.fxtwitter.com/{HANDLE}", headers={"User-Agent": "mteam.space live counters"})
    with urllib.request.urlopen(req, timeout=20) as r:
        n = json.load(r)["user"]["followers"]
    return int(n) if isinstance(n, int) and n > 0 else None

def today_numbers(now):
    day = now.strftime("%Y-%m-%d")
    out = {}
    with ro("life.db") as c:
        d = dict(c.execute("select metric, value from daily where day = ?", (day,)).fetchall())
        if "mac_keys" in d: out["words"] = round(d["mac_keys"] / 5)
        for k, m in (("prompts", "agent_turns"), ("taps", "taps"), ("unlocks", "unlocks"), ("sent", "msg_sent"), ("received", "msg_recv")):
            if m in d: out[k] = int(d[m])
        r = c.execute("select steps from health_steps where day = ?", (day,)).fetchone()
        if r and r[0] is not None: out["steps"] = int(r[0])
        # last night's sleep: the newest night that ended within the last 20 hours
        r = c.execute("select night, asleep_ms, end from health_nightly where asleep_ms > 0 order by night desc limit 1").fetchone()
        if r and r[2] and now.timestamp() * 1000 - r[2] < 20 * 3600e3: out["sleep_h"] = round(r[1] / 3600e3, 1)
    midnight = now.replace(hour=0, minute=0, second=0, microsecond=0)
    since = midnight.astimezone(ZoneInfo("UTC")).strftime("%Y-%m-%dT%H:%M")
    with ro("index.db") as c:
        r = c.execute("select count(distinct thread) from leaves where src = 'session' and ts >= ?", (since,)).fetchone()
        if r: out["sessions"] = int(r[0])
    return day, out

class Live:
    def __init__(self):
        self.lock = threading.Lock()
        self.body = b"{}"
        self.state = load_state()

    def refresh(self):
        now = datetime.now(TZ)
        s = self.state
        try:
            if time.time() - s.get("followers_at", 0) > FOLLOW_EVERY:
                n = followers()
                if n:
                    if s.get("followers") and n != s["followers"]: s["followers_prev"] = s["followers"]
                    s["followers"], s["followers_at"] = n, time.time()
        except Exception as e:
            print("followers:", e, flush=True)
        try:
            day, nums = today_numbers(now)
        except Exception as e:
            print("life.db:", e, flush=True); return
        save_state(s)
        live = {"day": day, "at": int(time.time()), **nums}
        if s.get("followers"):
            live["followers"] = s["followers"]
            if s.get("followers_prev"): live["followers_prev"] = s["followers_prev"]
        with self.lock: self.body = json.dumps(live, separators=(",", ":")).encode()
        print("refreshed", self.body.decode(), flush=True)

    def loop(self):
        while True:
            self.refresh()
            time.sleep(REFRESH)

LIVE = Live()

class H(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?")[0] != "/live.json":
            self.send_response(404); self.end_headers(); return
        with LIVE.lock: body = LIVE.body
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.send_header("cache-control", "public, max-age=600")
        self.send_header("content-length", str(len(body)))
        self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass

if __name__ == "__main__":
    threading.Thread(target=LIVE.loop, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
