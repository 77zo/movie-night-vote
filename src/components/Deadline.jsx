import { useState, useEffect } from 'react';
import { useI18n } from '../context/AppContext';
export function useRemaining(data) {
  const end = data?.room.voting_ends_at;
  const [now, set] = useState(Date.now);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => set(Date.now()), 250);
    return () => clearInterval(id);
  }, [end]);
  return end
    ? Math.max(0, Math.ceil(end - data.now - Math.max(0, now - data.received) / 1000))
    : null;
}
export default function Deadline({ seconds }) {
  const { tr } = useI18n();
  return (
    <strong>
      {seconds > 0
        ? tr('Time left ', 'المتبقي ') +
          Math.floor(seconds / 60) +
          ':' +
          String(seconds % 60).padStart(2, '0')
        : tr('Time is up. The host can close voting.', 'انتهى الوقت. يستطيع المضيف إغلاق التصويت.')}
    </strong>
  );
}
