"""Optional actual IndexedDB integration suite. Run only on an isolated local Vite origin.
Requires Python Playwright and a working Chromium executable. All data is synthetic."""
import argparse
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url",default="http://127.0.0.1:3000")
parser.add_argument("--chromium-path")
parser.add_argument("--serverless",action="store_true")
args=parser.parse_args()
assert urlparse(args.url).hostname in ("127.0.0.1","localhost"),"Loopback only"

TEST="""async () => {
  const {db}=await import('/src/core/storage-local.ts');
  const {deleteDeckCascade,deleteCardCascade,addCardsToDeck,saveReview,inspectDataIntegrity}=await import('/src/core/data-integrity.ts');
  const {restoreBackup,readBackupSnapshot}=await import('/src/core/backup.ts');
  const check=(v,m)=>{if(!v)throw Error(m)};
  const equal=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
  const fail=async(f,m)=>{let rejected=false;try{await f()}catch{rejected=true}check(rejected,m)};
  const modes=['reviews','quizReviews','clozeReviews'];
  const deck=(id,name)=>({id,name,language:'en',createdAt:100,isActive:true});
  const card=(id,deckId)=>({id,deckId,front:'synthetic-'+id,back:'test',createdAt:100});
  const review=(id,cardId)=>({id,cardId,grade:3,reviewedAt:100,nextDueAt:200,interval:1,ease:2.5});
  const data={decks:[deck(1,'Delete'),deck(2,'Keep'),deck(3,'Empty')],
    cards:[card(11,1),card(12,1),card(21,2)],
    reviews:[review(111,11),review(112,11),review(113,12),review(121,21)],
    quizReviews:[review(211,11),review(212,12),review(221,21)],
    clozeReviews:[review(311,11),review(312,12),review(321,21)]};
  const seed={version:3,app:'VokaOrbit',exportedAt:100,settings:null,data};
  const snapshot=async()=>Object.fromEntries(await Promise.all(['decks','cards',...modes].map(async name=>[name,await db[name].toArray()])));
  await restoreBackup(seed);
  const original=await snapshot();
  equal((await inspectDataIntegrity()).total,0,'healthy seed');
  await fail(()=>deleteCardCascade(11,2),'wrong deck rejected');
  equal(await snapshot(),original,'wrong deck unchanged');
  const inject=key=>{if(key===311)throw Error('synthetic delete failure')};
  db.clozeReviews.hook('deleting',inject);
  try{
    await fail(()=>deleteCardCascade(11,1),'card cascade failure');
    equal(await snapshot(),original,'card rollback all five tables');
    await fail(()=>deleteDeckCascade(1),'deck cascade failure');
    equal(await snapshot(),original,'deck rollback all five tables');
  }finally{db.clozeReviews.hook('deleting').unsubscribe(inject)}
  await deleteCardCascade(11,1);
  let current=await snapshot();
  for(const mode of modes) check(!current[mode].some(r=>r.cardId===11),'all rows removed '+mode);
  check(current.cards.length===2 && current.cards.some(c=>c.id===12),'sibling remains');
  await Promise.all(modes.map(mode=>fail(()=>saveReview(mode,11,3),'late review rejected '+mode)));
  equal(await snapshot(),current,'late review no changes');
  await deleteDeckCascade(1);
  await deleteDeckCascade(3);
  current=await snapshot();
  equal(current.decks,[data.decks[1]],'unrelated deck exactly retained');
  equal(current.cards,[data.cards[2]],'unrelated card exactly retained');
  for(const mode of modes) equal(current[mode],data[mode].filter(r=>r.cardId===21),'unrelated reviews exactly retained '+mode);
  await fail(()=>addCardsToDeck(1,[{front:'a',back:'b',createdAt:123}]),'late card creation rejected');
  equal(await snapshot(),current,'late card unchanged');
  const failAdd=(_key,obj)=>{if(obj.front==='fail')throw Error('synthetic add failure')};
  db.cards.hook('creating',failAdd);
  try{
    await fail(()=>addCardsToDeck(2,[{front:'ok',back:'a',createdAt:100},{front:'fail',back:'b',createdAt:100}]),'bulk add fails');
    equal(await snapshot(),current,'bulk add fully rolls back');
  }finally{db.cards.hook('creating').unsubscribe(failAdd)}
  await addCardsToDeck(2,[{front:'new',back:'new',createdAt:100}]);
  const added=await db.cards.where('deckId').equals(2).last();
  await Promise.allSettled([deleteCardCascade(added.id,2),...modes.map(mode=>saveReview(mode,added.id,3))]);
  equal((await inspectDataIntegrity()).total,0,'delete and pending review race no orphans');
  await Promise.allSettled([addCardsToDeck(2,[{front:'race',back:'test',createdAt:100}]),deleteDeckCascade(2)]);
  equal(await snapshot(),{decks:[],cards:[],reviews:[],quizReviews:[],clozeReviews:[]},'deck/add race no orphans');
  // Simulate legacy damage by inserting ONLY synthetic invalid records directly.
  await restoreBackup(seed);
  await db.cards.add(card(999,9999));
  for(const mode of modes){
    await db[mode].add(review(9000,999));
    await db[mode].add(review(9001,888));
  }
  const damaged=await snapshot();
  const report=await inspectDataIntegrity();
  equal(report,{cardsWithoutDeck:1,reviewsWithoutCard:{reviews:1,quizReviews:1,clozeReviews:1},
    reviewsWithOrphanCard:{reviews:1,quizReviews:1,clozeReviews:1},total:7},'legacy diagnosis');
  equal(await snapshot(),damaged,'diagnosis read-only');
  await fail(()=>readBackupSnapshot(),'normal export blocks damaged links');
  await fail(()=>saveReview('reviews',999,3),'review orphan parent rejected');
  equal(await snapshot(),damaged,'failed backup/write no changes');
  await deleteDeckCascade(1);
  const remain=await inspectDataIntegrity();
  equal(remain,report,'unrelated legacy orphans not cleaned');
  return ['cascade single/deck/empty','rollback single/deck','unrelated records exact','late writes rejected',
    'bulk rollback','write/delete race','read-only legacy diagnosis','old orphans preserved'];
}"""

with sync_playwright() as p:
    flags=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]
    if args.serverless: flags+=["--single-process","--no-zygote"]
    browser=p.chromium.launch(executable_path=args.chromium_path,args=flags)
    context=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True)
    page=context.new_page()
    page.goto(args.url+"/src/core/data-integrity.ts")
    print("PASS:",page.evaluate(TEST))
    page.goto(args.url)
    page.get_by_role("button",name="Stats",exact=True).click(timeout=10000)
    page.get_by_role("button",name="Daten prüfen").click()
    page.get_by_text("7 betroffene Datensätze gefunden.").wait_for()
    page.get_by_text("Karten ohne Deck: 1").wait_for()
    print("PASS: 360px read-only diagnostic")
    browser.close()
