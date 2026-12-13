import { useI18n } from '../context/AppContext';
import { Poster } from './UI';
import { memo } from 'react';
import { CheckIcon } from './Icons';
import { translateGenresList } from '../i18n';
import { count } from '../utils/initials';
/** @param {{n:object, phase:string, totalVotes:number, myVote:number|null, host:boolean, uid:number, act:Function, run:Function}} props */
export default memo(function NomineeItem({
  n,
  phase,
  totalVotes,
  myVote,
  host,
  uid,
  act,
  run,
  pending,
  expired,
  closed,
  winner,
  raffleDone,
}) {
  const { t, lang } = useI18n();
  const votes = Number(n.total || 0);
  const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
  const isMyVote = myVote === n.id;
  const isWinner = closed && winner && winner.id === n.id && raffleDone;
  const canRemove = phase === 'nominating' && (host || n.nominated_by === uid);
  const genresText = translateGenresList(n.genres, lang).join(', ');

  return (
    <li
      key={n.id}
      className={`nominee-item ${isWinner ? 'is-winner' : ''} ${isMyVote ? 'is-voted' : ''}`}
    >
      <div className="nominee-info">
        {n.poster ? (
          <Poster src={n.poster} alt="" className="nominee-thumb" />
        ) : (
          <div className="nominee-thumb blank" />
        )}
        <div className="nominee-text">
          <div className="nominee-title-row">
            <strong dir="ltr">{n.title}</strong>
            {isWinner && <span className="badge badge-winner">{t.winnerBadge}</span>}
          </div>
          <small className="nominee-meta">
            {[n.release_year, genresText].filter(Boolean).join(' · ')}
          </small>
          {n.nominated_by_name && (
            <small className="nominee-by">
              {t.nominatedBy} {n.nominated_by_name}
            </small>
          )}
          {closed && (
            <div className="vote-bar-wrap">
              <div className="vote-bar-fill" style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>
      </div>

      <div className="nominee-action">
        {phase === 'voting' ? (
          <button
            className={isMyVote ? 'btn-voted' : 'btn-primary'}
            disabled={expired || pending.startsWith('vote')}
            aria-pressed={isMyVote}
            onClick={() => act('vote', { nominee: n.id })}
          >
            {isMyVote ? (
              <>
                <CheckIcon /> {t.yourVote}
              </>
            ) : (
              t.voteBtn
            )}
          </button>
        ) : closed ? (
          <span className="vote-count-label">
            <strong>{count(votes, lang)}</strong> (
            {new Intl.NumberFormat(lang, { style: 'percent' }).format(pct / 100)})
          </span>
        ) : (
          <div className="nominee-badges-actions">
            <span className="badge">{t.nominatedBadge}</span>
            {canRemove && (
              <button
                type="button"
                className="btn-ghost btn-sm"
                disabled={pending === 'unnominate' + n.id}
                onClick={() => run('unnominate', t.removeBtn + ' · ' + n.title, { nominee: n.id })}
              >
                {t.removeBtn}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
});
