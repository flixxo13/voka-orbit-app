"""Optional integration smoke test for 1.3a -> 1.3b PWA update.
Requires Python Playwright + Chromium; does not add an app dependency.
Run on built dist directories, never against a real user origin. The test owns
an ephemeral loopback server and a fresh browser context with synthetic data.
"""
import argparse
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--old-dist", required=True, type=Path)
parser.add_argument("--new-dist", default=Path("dist"), type=Path)
parser.add_argument("--chromium-path", type=Path)
parser.add_argument("--serverless", action="store_true", help="Use single-process flags for isolated serverless Chromium only")
args = parser.parse_args()
old, new = args.old_dist.resolve(), args.new_dist.resolve()
for root in (old, new):
    for name in ("index.html", "manifest.webmanifest", "sw.js"):
        assert (root / name).is_file(), f"Missing built asset: {root / name}"
assert (old / "sw.js").read_bytes() != (new / "sw.js").read_bytes(), "Need two different service worker builds"
state = {"root": str(old)}

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *values, **kwargs):
        super().__init__(*values, directory=state["root"], **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *_):
        pass

SNAPSHOT = """async () => {
  const db = await new Promise((ok,no)=>{const r=indexedDB.open('VokaOrbitDB');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const tables=['decks','cards','reviews','quizReviews','clozeReviews'];
  const tx=db.transaction(tables,'readonly');
  const records=await Promise.all(tables.map(t=>new Promise((ok,no)=>{const r=tx.objectStore(t).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})));
  db.close();
  return {tables:Object.fromEntries(tables.map((t,i)=>[t,records[i]])),settings:JSON.parse(localStorage.getItem('vokaorbit_settings_v2'))};
}"""
SEED = """async () => {
  const db=await new Promise((ok,no)=>{const r=indexedDB.open('VokaOrbitDB');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  await new Promise((ok,no)=>{
    const tx=db.transaction(['decks','cards','reviews','quizReviews','clozeReviews'],'readwrite');
    tx.oncomplete=ok; tx.onerror=()=>no(tx.error); tx.onabort=()=>no(tx.error);
    const d=tx.objectStore('decks').getAll();
    d.onsuccess=()=>{
      const c=tx.objectStore('cards').add({deckId:d.result[0].id,front:'apple',back:'Apfel',exampleFront:'An apple a day',exampleBack:'Ein Apfel am Tag',createdAt:1700000000000});
      c.onsuccess=()=>{for(const t of ['reviews','quizReviews','clozeReviews'])tx.objectStore(t).add({cardId:c.result,grade:3,interval:2,ease:2.5,reviewedAt:1700000000000,nextDueAt:1700172800000})};
    };
  });
  db.close();
}"""

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as playwright:
        flags = ["--disable-dev-shm-usage"]
        if args.serverless:
            flags.extend(["--no-sandbox", "--disable-gpu", "--single-process", "--no-zygote"])
        launch = {"args": flags}
        if args.chromium_path:
            launch["executable_path"] = str(args.chromium_path.resolve())
        browser = playwright.chromium.launch(**launch)
        context = browser.new_context(viewport={"width":360,"height":800}, device_scale_factor=2, is_mobile=True, has_touch=True, service_workers="allow")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        # Old build contains an external font declaration; no network required for this fixture.
        context.route("https://fonts.googleapis.com/**", lambda route: route.abort())
        context.route("https://fonts.gstatic.com/**", lambda route: route.abort())
        page.goto(url, wait_until="domcontentloaded")
        page.get_by_text("Dein Orbit", exact=True).wait_for(timeout=15000)
        page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=30000)
        assert page.evaluate('async()=> (await (await fetch("/manifest.webmanifest")).json()).lang!=="de"'), "Expected old 1.3a manifest"
        page.get_by_role("button", name="Erstes Deck erstellen").click()
        page.get_by_placeholder("z.B. Felix, Nova, Cosmo…").fill("Update-Test")
        page.get_by_role("button", name="Mission starten").click()
        page.get_by_placeholder("z.B. Englisch Grundwortschatz").fill("Update Testdeck")
        page.get_by_role("button", name="Erstellen", exact=True).click()
        page.get_by_text("Update Testdeck", exact=True).wait_for(timeout=15000)
        page.evaluate(SEED)
        before = page.evaluate(SNAPSHOT)
        assert all(len(items) == 1 for items in before["tables"].values())
        assert before["settings"]["profile"]["callsign"] == "Update-Test"
        print("Prior build: all five tables and profile seeded", flush=True)
        # Do not mistake a new manifest fetched from the server for worker activation.
        page.evaluate("""() => {window.__controllerChanges=0; navigator.serviceWorker.addEventListener('controllerchange',()=>window.__controllerChanges++);}""")
        state["root"] = str(new)
        page.evaluate("async()=>{const r=await navigator.serviceWorker.ready;await r.update()}")
        page.wait_for_function("window.__controllerChanges > 0",timeout=30000)
        page.wait_for_function('async()=>{try{const m=await (await fetch("/manifest.webmanifest")).json();return m.lang==="de" && m.icons.some(i=>i.purpose?.includes("maskable"))}catch{return false}}',timeout=30000)
        page.reload(wait_until="domcontentloaded")
        page.get_by_text("Update Testdeck", exact=True).wait_for(timeout=15000)
        page.evaluate("document.fonts.ready")
        assert "Plus Jakarta Sans Variable" in page.evaluate("getComputedStyle(document.body).fontFamily")
        assert before == page.evaluate(SNAPSHOT), "DB/settings changed after update"
        print("New worker/build loaded; settings and five tables unchanged", flush=True)
        context.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        page.get_by_text("Update Testdeck", exact=True).wait_for(timeout=15000)
        assert before == page.evaluate(SNAPSHOT)
        assert not page.evaluate("navigator.onLine")
        assert not errors, errors
        print("Updated app offline; all five tables and settings unchanged; 0 JS page errors", flush=True)
        browser.close()
finally:
    server.shutdown()
    server.server_close()
