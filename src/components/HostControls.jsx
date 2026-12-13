import { useState } from 'react';
import { useI18n } from '../context/AppContext';
export default function HostControls({ room, run, nominees, winner, pending }) {
  const [minutes, set] = useState(0),
    { t, tr } = useI18n();
  const action = (op, title, disabled = false, extra = {}) => (
    <button
      className="btn-primary"
      disabled={pending === op || disabled}
      onClick={() => run(op, title, extra)}
    >
      {title}
    </button>
  );
  return (
    <div className="host-controls row">
      {room.phase === 'nominating' ? (
        <>
          <label>
            {tr('Minutes · 0 for no limit', 'الدقائق · ٠ بدون حد')}
            <input
              type="number"
              min="0"
              max="1440"
              value={minutes}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          {action('open', t.openVoting, nominees.length < 2, { minutes: Number(minutes) })}
        </>
      ) : room.phase === 'voting' ? (
        action('close', t.closeVoting)
      ) : winner ? (
        action('new_round', t.newRound)
      ) : (
        <>
          {action('raffle', tr('Draw by raffle', 'حسم بالقرعة'))}
          {action('runoff', tr('Revote', 'إعادة التصويت'))}
        </>
      )}
    </div>
  );
}
