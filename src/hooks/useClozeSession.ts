import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getClozeCards, submitClozeReview, type ClozeData } from '../core/cloze-session';
import { createClozeRound } from '../core/cloze-progress';

export function useClozeSession(deckId?: number) {
  const [cards, setCards] = useState<ClozeData[]>([]);
  const [batchOffset, setBatchOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [reviewError, setReviewError] = useState<string|null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [round, setRound] = useState(() => createClozeRound(0));
  const activeRound = useRef(round);
  const [rows, setRows] = useState(round.snapshot());
  const [showTranslation, setShowTranslation] = useState<boolean[]>([false, false, false]);
  const [showHints, setShowHints] = useState(false);
  const mounted = useRef(false);
  const loadVersion = useRef(0);

  const resetRound = useCallback((size: number) => {
    const next = createClozeRound(size);
    activeRound.current = next;
    setRound(next);
    setRows(next.snapshot());
    setShowTranslation([false,false,false]);
    setShowHints(false);
  }, []);

  const loadSession = useCallback(async () => {
    const version = ++loadVersion.current;
    setIsLoading(true);
    setReviewError(null);
    try {
      const clozeCards = await getClozeCards(15);
      if (!mounted.current || version !== loadVersion.current) return;
      setCards(clozeCards);
      setBatchOffset(0);
      resetRound(Math.min(3,clozeCards.length));
      setIsFinished(false);
    } catch (error) {
      if (mounted.current && version === loadVersion.current)
        setReviewError(error instanceof Error ? error.message : 'Lückentext konnte nicht geladen werden.');
    } finally {
      if (mounted.current && version === loadVersion.current) setIsLoading(false);
    }
  }, [resetRound]);

  useEffect(() => {
    mounted.current = true;
    void loadSession();
    return () => { mounted.current = false; loadVersion.current++; };
  }, [loadSession]);

  const currentBatch = useMemo(() => cards.slice(batchOffset * 3, batchOffset * 3 + 3), [cards,batchOffset]);
  const randomizedHintPool = useMemo(() => {
    const words = currentBatch.map(c => c.targetWord);
    for (let i=words.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [words[i],words[j]]=[words[j],words[i]];
    }
    return words;
  },[currentBatch]);

  useEffect(() => {
    if (!rows.length || !rows.every(r => r.status === 'saved') || isFinished) return;
    const timer = setTimeout(() => {
      if (activeRound.current !== round) return;
      const nextOffset = batchOffset + 1;
      if (nextOffset*3 >= cards.length) setIsFinished(true);
      else {
        setBatchOffset(nextOffset);
        resetRound(Math.min(3,cards.length-nextOffset*3));
      }
    },900);
    return () => clearTimeout(timer);
  },[rows,round,batchOffset,cards.length,isFinished,resetRound]);

  const syncRound = () => {
    if (mounted.current && activeRound.current === round) setRows(round.snapshot());
  };
  const saveFor = (index: number) => async (grade: 2|4) => {
    const id = currentBatch[index]?.card.id;
    if (!id) throw new Error('Keine gültige Karte für die Bewertung.');
    await submitClozeReview(id,grade);
  };
  const handleTyping = (index: number,value: string) => {
    if (activeRound.current !== round || !currentBatch[index]) return;
    const pending = round.type(index,value,currentBatch[index].targetWord,saveFor(index));
    syncRound();
    if (pending) void pending.then(syncRound);
  };
  const retryRow = (index: number) => {
    if (activeRound.current !== round || !currentBatch[index]) return;
    const pending = round.retry(index,saveFor(index));
    syncRound();
    if (pending) void pending.then(syncRound);
  };
  const toggleTranslation = (index: number) => setShowTranslation(prev => prev.map((v,i)=>i===index?!v:v));
  return {
    cards,currentBatch,batchOffset,
    inputs: rows.map(r=>r.input),
    solved: rows.map(r=>r.status==='saved'),
    hadError: rows.map(r=>r.hadError),
    rows,retryRow,showTranslation,showHints,setShowHints,randomizedHintPool,
    handleTyping,toggleTranslation,isLoading,isFinished,reviewError,restart:loadSession,
  };
}
