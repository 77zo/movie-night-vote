import { api } from '../api/client';
import { memo, useState, useEffect } from 'react';
import { useI18n } from '../context/AppContext';
import { translateGenresList, useTranslatedSynopsis } from '../i18n';
import { Modal, Poster } from './UI';
/** @param {{film:object,busy:boolean,added?:object,nominate:Function}} props */
export default memo(function FilmCard({ film, busy, added, nominate }) {
  const { lang, t } = useI18n(),
    [open, show] = useState(false);
  const [description, setDescription] = useState(film.description);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open || description) return;
    const controller = new AbortController();
    setLoading(true);
    api('details', { movie: film.id }, {}, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDescription(result.description);
      })
      .catch(() => {
        /* Keep the card usable when metadata is unavailable. */
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [open, description, film.id]);
  const synopsis = useTranslatedSynopsis(open ? description : '', lang, film.id);
  const meta = [film.year, ...translateGenresList(film.tags, lang)].filter(Boolean).join(' · ');
  const button = (
    <button
      className={added ? 'btn-voted full' : 'btn-primary full'}
      disabled={busy || !!added}
      onClick={() => {
        show(false);
        nominate(film.id);
      }}
    >
      {added
        ? added.nominated_by_name
          ? t.nominatedBy + ' ' + added.nominated_by_name
          : t.nominatedDone
        : busy
          ? t.pleaseWait
          : t.nominateBtn}
    </button>
  );
  return (
    <article className="film-card">
      <button className="poster-wrap" aria-label={film.title} onClick={() => show(true)}>
        <Poster src={film.poster} />
      </button>
      <div className="film-body">
        <small className="film-meta">{meta}</small>
        <h3 dir="ltr">{film.title}</h3>
        {button}
      </div>
      {open && (
        <Modal title={film.title} close={() => show(false)}>
          <Poster src={film.poster} />
          <p>{meta}</p>
          <p dir="auto">{loading ? t.loadingFilms : synopsis || description || t.noSynopsis}</p>
          {button}
        </Modal>
      )}
    </article>
  );
});
