"""Optional synthetic IndexedDB/LocalStorage backup integration test.
Run with Python Playwright, Chromium and a local Vite dev server.
Only a fresh browser context on loopback is used.
"""
import argparse
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://127.0.0.1:3000")
parser.add_argument("--chromium-path")
parser.add_argument("--serverless", action="store_true")
args = parser.parse_args()
assert urlparse(args.url).hostname in ("127.0.0.1", "localhost"), "Loopback only"

TEST = """async () => {
  const {db} = await import('/src/core/storage-local.ts');
  const {readBackupSnapshot, parseBackupFile, restoreBackup, mergeBackup} = await import('/src/core/backup.ts');
  const check=(v,m)=>{if(!v)throw Error(m)};
  const equal=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
  const fail=async(f,m)=>{let rejected=false;try{await f()}catch{rejected=true}check(rejected,m)};
  const key='vokaorbit_settings_v2';
  const review=(id,cardId)=>({id,cardId,grade:3,reviewedAt:100,nextDueAt:200,interval:1,ease:2.5});
  const fixture=(id,name)=>({app:'VokaOrbit',version:3,exportedAt:123,settings:{theme:'dark',xp:id},
    data:{decks:[{id,name,language:'en',createdAt:100,isActive:true}],
    cards:[{id:id+1,deckId:id,front:'synthetic',back:'test',createdAt:100,exampleFront:'synthetic test'}],
    reviews:[review(id+2,id+1)],quizReviews:[review(id+3,id+1)],clozeReviews:[review(id+4,id+1)]}});
  const seed=fixture(11,'Seed'), target=fixture(101,'Target');
  localStorage.setItem(key,JSON.stringify({theme:'light',xp:0}));
  await restoreBackup(seed);
  const snap=async()=>{const {data,settings}=await readBackupSnapshot();return {data,settings}};
  const original=await snap();
  equal(original.data,seed.data,'full seed');
  equal(original.settings,{theme:'light',xp:11},'theme preservation');
  const exportObject=await readBackupSnapshot();
  check(exportObject.version===3,'format');
  const parsed=await parseBackupFile(new File([JSON.stringify(exportObject)],'test.json'));
  equal(parsed,exportObject,'roundtrip');
  const bad=structuredClone(target);bad.data.clozeReviews[0].cardId=999;
  await fail(()=>restoreBackup(bad),'invalid restore rejected');
  equal(await snap(),original,'invalid restore untouched');
  await fail(()=>mergeBackup(bad),'invalid merge rejected');
  equal(await snap(),original,'invalid merge untouched');
  const inject=()=>{throw Error('synthetic write failure')};
  db.clozeReviews.hook('creating',inject);
  try{
    await fail(()=>restoreBackup(target),'IDB rollback restore');
    equal(await snap(),original,'restore rollback all five tables/settings');
    await fail(()=>mergeBackup(target),'IDB rollback merge');
    equal(await snap(),original,'merge rollback all five tables/settings');
  }finally{db.clozeReviews.hook('creating').unsubscribe(inject)}
  const setItem=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){if(k===key)throw Error('synthetic quota failure');return setItem.call(this,k,v)};
  try{await fail(()=>restoreBackup(target),'settings failure rejects restore')}
  finally{Storage.prototype.setItem=setItem}
  equal(await snap(),original,'settings failure rolls back IDB');
  let injected=false;
  Storage.prototype.setItem=function(k,v){
    setItem.call(this,k,v);
    if(k===key && !injected){injected=true;db.constructor.currentTransaction.abort()}
  };
  try{await fail(()=>restoreBackup(target),'abort after settings write')}
  finally{Storage.prototype.setItem=setItem}
  check(injected,'post-settings failure injected');
  equal(await snap(),original,'settings compensation on final IDB abort');
  const counts=await restoreBackup(target);
  equal(Object.values(counts),[1,1,1,1,1],'restore counts');
  equal((await snap()).data,target.data,'target fully restored');
  const old=structuredClone(seed);old.version=1;delete old.settings;delete old.data.quizReviews;delete old.data.clozeReviews;
  await restoreBackup(old);
  const legacy=await snap();
  equal(legacy.data.clozeReviews,[],'old restore removes stale cloze');
  equal(legacy.data.quizReviews,[],'old restore removes stale quiz');
  equal(legacy.settings,{theme:'light',xp:101},'legacy missing settings unchanged');
  const result=await mergeBackup(target);
  equal(Object.values(result),[1,1,1,1,1],'merge counts');
  const merged=await snap();
  equal(merged.settings,legacy.settings,'merge preserves settings');
  const addedDeck=merged.data.decks.find(d=>d.name==='Target');
  const addedCard=merged.data.cards.find(c=>c.deckId===addedDeck.id);
  check(addedCard && addedCard.id!==target.data.cards[0].id,'card remapped');
  for(const t of ['reviews','quizReviews','clozeReviews']){
    check(merged.data[t].some(r=>r.cardId===addedCard.id),'remapped '+t);
  }
  check(merged.data.decks.length===2 && merged.data.cards.length===2,'appends');
  return ['v3 complete roundtrip','invalid restore/merge unchanged','restore/merge IDB rollback','settings quota rollback','post-settings commit abort compensation','v1 restore clears stale quiz/cloze','merge remaps all modes and retains settings'];
}"""

with sync_playwright() as p:
    flags = ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]
    if args.serverless:
        flags += ["--single-process", "--no-zygote"]
    browser = p.chromium.launch(executable_path=args.chromium_path, args=flags)
    context = browser.new_context(viewport={"width":360,"height":800}, is_mobile=True, has_touch=True, accept_downloads=True)
    page = context.new_page()
    # Transformed module as text document; no app mounted while injecting failures.
    page.goto(args.url + "/src/core/backup-format.ts")
    print("PASS:", page.evaluate(TEST))
    # UI: verify export download and replacement confirmation with synthetic data.
    page.goto(args.url)
    # First launch profile may show; test uses existing fixture settings, app can still prompt.
    page.wait_for_timeout(1200)
    page.get_by_role("button", name="Stats", exact=True).click(timeout=10000)
    page.locator("#backup-export-btn").wait_for()
    with page.expect_download() as downloaded:
        page.locator("#backup-export-btn").click()
    import json
    from pathlib import Path
    data = json.loads(Path(downloaded.value.path()).read_text())
    assert data["version"] == 3 and len(data["data"]["clozeReviews"]) == 1
    inp = page.locator('input[type=file][accept=".json"]')
    inp.set_input_files({"name":"test.json","mimeType":"application/json","buffer":json.dumps(data).encode()})
    page.get_by_role("button", name="Alles ersetzen", exact=True).click()
    page.get_by_role("button", name="Alles endgültig ersetzen").wait_for()
    page.get_by_role("button", name="Zurück", exact=True).click()
    inp.set_input_files({"name":"invalid.json","mimeType":"application/json","buffer":b"{"})
    page.get_by_text("Backup ist keine gültige JSON-Datei.").wait_for()
    page.get_by_role("button", name="Alles ersetzen", exact=True).wait_for(state="hidden")
    data["version"]=2
    del data["data"]["clozeReviews"]
    inp.set_input_files({"name":"legacy.json","mimeType":"application/json","buffer":json.dumps(data).encode()})
    page.get_by_text("Älteres Backup:", exact=False).wait_for()
    page.get_by_role("button", name="Alles ersetzen", exact=True).click()
    with page.expect_navigation():
        page.get_by_role("button", name="Alles endgültig ersetzen").click()
    page.get_by_role("button", name="Stats", exact=True).click(timeout=10000)
    page.get_by_text("Erfolgreich alle Daten ersetzt:", exact=False).wait_for()
    remaining = page.evaluate("""async () => {
      const {readBackupSnapshot}=await import('/src/core/backup.ts');
      return (await readBackupSnapshot()).data.clozeReviews.length;
    }""")
    assert remaining == 0
    print("PASS: v2 confirmed UI restore, reload, success notice, stale cloze cleared")
    print("PASS: 360px UI export v3, explicit replace confirmation, invalid file clears prior selection, legacy warning")
    browser.close()
