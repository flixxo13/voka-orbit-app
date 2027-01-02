import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { db, type Card } from '../core/storage-local';
import { createLearningStatsInput, summarizeLearningStats, utcDayStart } from '../core/learning-stats';

// Time changes are not IndexedDB events. Refresh at most once a minute while
// visible, and immediately on returning. Re-read the database only on a new UTC day
// or a live-query invalidation; the minute update uses the compact cached input.
function useStatsClock() {
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    let timer: ReturnType<typeof setInterval> | undefined;
    const update=()=>setNow(Date.now());
    const visibility=()=>{
      if(timer!==undefined)clearInterval(timer);
      timer=undefined;
      if(!document.hidden){update();timer=setInterval(update,60_000);}
    };
    visibility();
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('focus',update);
    return ()=>{
      if(timer!==undefined)clearInterval(timer);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('focus',update);
    };
  },[]);
  return now;
}

export function useStatsOverview(includeDetails=false) {
  const now=useStatsClock();
  const dayStart=utcDayStart(now);
  const data=useLiveQuery(async()=>{
    return db.transaction('r',[db.decks,db.cards,db.reviews,db.quizReviews,db.clozeReviews],async()=>{
      const decks=await db.decks.toArray();
      const keys: Pick<Card,'id'|'deckId'>[]=[];
      const cards:Card[]=[];
      const activeIds=new Set(decks.filter(d=>d.isActive!==false).map(d=>d.id));
      await db.cards.each(c=>{
        keys.push({id:c.id,deckId:c.deckId});
        if(includeDetails&&activeIds.has(c.deckId))cards.push(c);
      });
      const collector=createLearningStatsInput(decks,keys,dayStart);
      await db.reviews.each(r=>collector.addReview(r,'classic'));
      await db.quizReviews.each(r=>collector.addReview(r,'quiz'));
      await db.clozeReviews.each(r=>collector.addReview(r,'cloze'));
      const input=collector.finish();
      const names=new Map(decks.map(d=>[d.id,d.name]));
      const detailed=includeDetails?cards.map(card=>({
        ...card,review:card.id===undefined?undefined:input.latest.get(card.id),
        deckName:names.get(card.deckId)??'Unbekannt',
      })).sort((a,b)=>{
        if(a.review&&b.review)return a.review.nextDueAt-b.review.nextDueAt;
        if(a.review)return -1;
        if(b.review)return 1;
        return b.createdAt-a.createdAt;
      }):undefined;
      return {input,detailed};
    });
  },[dayStart,includeDetails]);
  return useMemo(()=>{
    if(!data)return undefined;
    return {...summarizeLearningStats(data.input,Date.now()),decks:data.input.decks,detailed:data.detailed};
  },[data,now]);
}
