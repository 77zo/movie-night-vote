import { useEffect, useState, useRef } from 'react';
import confetti from 'canvas-confetti';
export function useRaffle(data) {
  const [replay, start] = useState(0),
    [active, highlight] = useState(null),
    [completed, finish] = useState('');
  const winner = data?.winner?.id,
    ids = data?.tieBroken ? data.tiedNominees.map((n) => n.id).join(',') : '';
  const key = [data?.room.round_no, winner, ids, replay].join('/');
  const celebrated = useRef('');
  useEffect(() => {
    if (!winner) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function done() {
      highlight(winner);
      finish(key);
      if (!reduced && !replay && celebrated.current !== key) {
        celebrated.current = key;
        confetti({ particleCount: 70, disableForReducedMotion: true });
      }
    }
    if (!ids || reduced) {
      done();
      return;
    }
    let step = 0;
    const values = ids.split(',').map(Number);
    const timer = setInterval(() => {
      highlight(values[step++ % values.length]);
      if (step >= 14) {
        clearInterval(timer);
        done();
      }
    }, 130);
    return () => clearInterval(timer);
  }, [key, ids, winner, replay]);
  return {
    raffleActiveId: active,
    raffleDone: !ids || completed === key,
    replayRaffle: () => start((n) => n + 1),
  };
}
