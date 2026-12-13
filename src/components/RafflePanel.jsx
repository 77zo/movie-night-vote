import { useI18n } from '../context/AppContext';
import { Poster } from './UI';
import { DiceIcon } from './Icons';
export default function RafflePanel({
  tiedNominees,
  winner,
  raffleActiveId,
  raffleDone,
  replayRaffle,
}) {
  const { t } = useI18n();
  return (
    <section className="panel raffle-panel">
      <div className="section-head">
        <div className="raffle-title">
          <DiceIcon />
          <h2>{t.raffleTitle}</h2>
        </div>
        {raffleDone && (
          <button type="button" className="btn-ghost" onClick={replayRaffle}>
            {t.replayDraw}
          </button>
        )}
      </div>
      <p className="muted-sub">{t.raffleDesc(tiedNominees.length, tiedNominees[0].total)}</p>
      <div className="raffle-grid">
        {tiedNominees.map((item) => {
          const isHighlighted = raffleActiveId === item.id;
          const isSelectedWinner = raffleDone && winner && winner.id === item.id;
          return (
            <div
              key={item.id}
              className={`raffle-card ${isHighlighted ? 'highlighting' : ''} ${isSelectedWinner ? 'selected-winner' : ''}`}
            >
              {item.poster && <Poster src={item.poster} alt="" className="raffle-thumb" />}
              <div>
                <strong dir="ltr">{item.title}</strong>
                {item.release_year && <small>{item.release_year}</small>}
              </div>
              {isSelectedWinner && <span className="badge badge-winner">{t.drawnBadge}</span>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
