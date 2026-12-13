import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useI18n, useToast } from '../context/AppContext';

function usePolling(refresh, delay) {
  useEffect(() => {
    let timer,
      controller,
      disposed = false;
    async function poll() {
      clearTimeout(timer);
      controller?.abort();
      if (disposed || document.hidden || !navigator.onLine) return;
      const current = new AbortController();
      controller = current;
      await refresh(current.signal);
      if (!disposed && !current.signal.aborted) timer = setTimeout(poll, delay);
    }
    poll();
    document.addEventListener('visibilitychange', poll);
    window.addEventListener('online', poll);
    window.addEventListener('offline', poll);
    return () => {
      disposed = true;
      controller?.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', poll);
      window.removeEventListener('online', poll);
      window.removeEventListener('offline', poll);
    };
  }, [refresh, delay]);
}
export function useRoom(code) {
  const [data, update] = useState(null),
    [network, status] = useState(''),
    [error, fail] = useState(''),
    [pending, set] = useState(''),
    [optimistic, vote] = useState(null);
  const latest = useRef(0),
    joined = useRef(false),
    sending = useRef(false),
    navigate = useNavigate(),
    toast = useToast(),
    { tr } = useI18n();
  const refresh = useCallback(
    async (signal) => {
      if (sending.current) return;
      const id = ++latest.current;
      try {
        let d;
        try {
          d = await api('room', undefined, { code }, signal);
        } catch (e) {
          if (signal?.aborted || e.status !== 404 || joined.current) throw e;
          joined.current = true;
          await api('join', { code }, {}, signal);
          d = await api('room', undefined, { code }, signal);
        }
        if (id !== latest.current || signal?.aborted) return;
        joined.current = true;
        update((prev) => ({
          ...d,
          nominees:
            JSON.stringify(prev?.nominees) === JSON.stringify(d.nominees)
              ? prev.nominees
              : d.nominees,
          received: Date.now(),
        }));
        status('');
      } catch (e) {
        if (id === latest.current && !signal?.aborted) {
          status(e.message);
          if ((e.status === 404 && joined.current) || e.code === 'BLOCKED') {
            toast(e.message);
            navigate('/', { replace: true });
          }
        }
      }
    },
    [code, navigate, toast],
  );
  usePolling(refresh, data?.room.phase === 'closed' ? 10000 : 3500);
  const round = data?.room.round_no;
  const act = useCallback(
    async (op, extra = {}) => {
      if (sending.current)
        return toast(tr('Please wait for the previous action', 'انتظر اكتمال الطلب السابق'));
      sending.current = true;
      latest.current++;
      fail('');
      set(op + (extra.movie ?? extra.nominee ?? ''));
      if (op === 'vote') vote(extra.nominee);
      try {
        await api(op, { code, round, ...extra });
        if (['leave', 'delete_room'].includes(op)) {
          navigate('/', { replace: true });
          return;
        }
        toast(
          op === 'vote'
            ? tr('Vote saved', 'تم حفظ صوتك')
            : op === 'nominate'
              ? tr('Film nominated', 'تم ترشيح الفيلم')
              : tr('Room updated', 'تم تحديث الغرفة'),
        );
      } catch (e) {
        fail(e.message);
      } finally {
        sending.current = false;
        if (!['leave', 'delete_room'].includes(op)) await refresh();
        set('');
        vote(null);
      }
    },
    [code, round, navigate, refresh, toast, tr],
  );
  return { data, error, network, pending, act, optimistic, refresh };
}
