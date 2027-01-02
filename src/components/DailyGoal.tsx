import { useState } from 'react';
import { dailyGoalProgress } from '../core/learning-stats';
import { useSettings } from '../hooks/useSettings';

export function DailyGoal({reviewed,editable=false}: {reviewed:number|null;editable?:boolean}) {
  const {settings,updateSettings}=useSettings();
  const [editing,setEditing]=useState(false);
  const [draft,setDraft]=useState('');
  const [error,setError]=useState<string|null>(null);
  const goal=settings.dailyGoal;
  if(reviewed===null)return <div role="status" className="glass-card p-3 text-xs">Tagesfortschritt wird aktualisiert…</div>;
  const progress=dailyGoalProgress(reviewed,goal);
  return (
    <section className="glass-card p-3.5 space-y-2" aria-label="Tagesziel">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-bold text-sm">Heute bearbeitet</h3>
        <span className="font-black text-sm text-violet-400">{reviewed}{progress.enabled?' / '+goal:''}</span>
      </div>
      {progress.enabled&&<div role="progressbar" aria-label="Tagesziel" aria-valuenow={Math.min(reviewed,goal)} aria-valuemin={0} aria-valuemax={goal} className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full bg-violet-500 rounded-full" style={{width:progress.percent+'%'}}/>
      </div>}
      <p className="text-xs opacity-70">{progress.enabled?(progress.reached?'Tagesziel erreicht':progress.remaining+' bis zum Tagesziel'):'Kein Tagesziel eingestellt'} · Eindeutige Karten mit heute datierter Bewertung, alle vorhandenen Decks und Lernmodi (UTC).</p>
      {editable && !editing && <button className="min-h-11 px-2 text-sm text-violet-400 font-semibold" onClick={()=>{setDraft(String(goal));setError(null);setEditing(true);}}>Tagesziel ändern</button>}
      {editable && editing && <form className="flex flex-col gap-2" onSubmit={event=>{
        event.preventDefault();
        const value=Number(draft);
        if(!draft.trim()||!Number.isSafeInteger(value)||value<0){setError('Bitte eine nichtnegative ganze Zahl eingeben.');return;}
        if(!updateSettings({dailyGoal:value})){setError('Tagesziel konnte nicht gespeichert werden.');return;}
        setEditing(false);setError(null);
      }}>
        <label className="text-xs font-medium" htmlFor="daily-goal-edit">Karten pro Tag (0 = deaktiviert)</label>
        <input id="daily-goal-edit" type="number" inputMode="numeric" min="0" step="1" value={draft} onChange={event=>setDraft(event.target.value)} className="min-h-11 rounded-xl bg-black/10 border border-white/20 px-3 text-base"/>
        {error&&<p role="alert" className="text-sm text-amber-400">{error}</p>}
        <div className="flex gap-2"><button type="submit" className="min-h-11 flex-1 bg-violet-600 rounded-xl text-white text-sm font-bold">Speichern</button>
        <button type="button" className="min-h-11 flex-1 rounded-xl border border-white/15 text-sm" onClick={()=>{setEditing(false);setError(null);}}>Abbrechen</button></div>
      </form>}
    </section>
  );
}
