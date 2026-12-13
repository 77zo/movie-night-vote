import { useI18n } from '../context/AppContext';
import { Poster } from './UI';
import { count } from '../utils/initials';
import { TrophyIcon } from './Icons';
import { translateGenresList, useTranslatedSynopsis } from '../i18n';
export default function WinnerSpotlight({ winner, tieBroken, code }) {
  const { lang, t } = useI18n();
  const translatedDescription = useTranslatedSynopsis(
    winner?.description || '',
    lang,
    winner.movie_id,
    code,
  );
  const genres = translateGenresList(winner?.genres, lang);

  return (
    <section className="winner-spotlight" aria-live="polite">
      <div className="winner-poster-wrap">
        {winner.poster ? (
          <Poster className="winner-poster" src={winner.poster} alt={winner.title} />
        ) : (
          <div className="winner-poster blank">{t.posterUnavailable}</div>
        )}
      </div>
      <div className="winner-details">
        <div className="winner-badge-row">
          <span className="winner-badge">
            <TrophyIcon />
            {tieBroken ? t.winnerByRaffle : t.tonightsWinner}
          </span>
          <span className="vote-pill">{count(winner.total, lang)}</span>
        </div>

        {/* Movie title stays in English as requested */}
        <h2 className="winner-title" dir="ltr">
          {winner.title}
        </h2>

        <div className="winner-meta">
          {winner.release_year && (
            <span className="meta-chip year-chip">{winner.release_year}</span>
          )}
          {genres.map((g) => (
            <span key={g} className="meta-chip genre-chip">
              {g}
            </span>
          ))}
        </div>

        {winner.description ? (
          <p className="winner-description">{translatedDescription || winner.description}</p>
        ) : (
          <p className="winner-description muted-sub">{t.noSynopsis}</p>
        )}
      </div>
    </section>
  );
}
