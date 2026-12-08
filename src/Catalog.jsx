import React, {useEffect, useState} from 'react';
import {api} from './api';

export default function Catalog({nominate, nominees, busy}) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('');
  const [genres, setGenres] = useState([]);

  return <section>
    <h2>Discover films</h2>
    <form className="filters" onSubmit={event => {event.preventDefault(); setQuery(text.trim());}}>
      <label>Search by title<input type="search" value={text} onChange={event => setText(event.target.value)} maxLength="100"/></label>
      <button>Search</button>
      <label>Genre<select value={genre} onChange={event => setGenre(event.target.value)}>
        <option value="">All</option>
        {genres.map(value => <option key={value}>{value}</option>)}
      </select></label>
    </form>
    <FilmResults key={JSON.stringify([query, genre])} {...{query, genre, setGenres, nominate, nominees, busy}}/>
    <p className="credit">Film data and posters provided by Cinemeta, Stremio’s official catalog add-on.</p>
  </section>;
}

function FilmResults({query, genre, setGenres, nominate, nominees, busy}) {
  const [films, setFilms] = useState([]);
  const [skip, setSkip] = useState(0);
  const [next, setNext] = useState(null);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api('movies', undefined, {q: query, genre, skip}).then(result => {
      if (!active) return;
      setGenres(result.genres);
      setFilms(previous => [...new Map([...previous, ...result.films].map(film => [film.id, film])).values()]);
      setNext(result.next);
    }).catch(problem => {
      if (active) setError(problem.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [query, genre, skip, retry, setGenres]);

  return <>
    {loading && <p role="status">Loading films…</p>}
    {error && <p role="alert">{error} <button onClick={() => {
      setError(''); setLoading(true); setRetry(value => value + 1);
    }}>Retry</button></p>}
    {!loading && !error && !films.length && <p>No matching films. Try another title or genre.</p>}
    <div className="grid">{films.map(film => {
      const added = nominees.some(item => item.movie_id === film.id);
      return <article key={film.id}>
        {film.poster ? <img className="poster" src={film.poster} alt="" loading="lazy"/> : <div className="poster blank">Poster unavailable</div>}
        <small>{[film.year, film.tags.join(', ')].filter(Boolean).join(' · ')}</small>
        <h3>{film.title}</h3>
        {film.description && <details><summary>Synopsis</summary><p>{film.description}</p></details>}
        <button disabled={busy || added} onClick={() => nominate(film.id)}>{added ? 'Nominated' : 'Nominate'}</button>
      </article>;
    })}</div>
    {next !== null && !loading && !error && <button onClick={() => {
      setLoading(true); setSkip(next);
    }}>Load more</button>}
  </>;
}
