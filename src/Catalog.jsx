import React,{useEffect,useState} from 'react';
import {api} from './api';
export default function Catalog({nominate,nominees,busy}) {
  const [text,setText]=useState(''),[query,setQuery]=useState(''),[filter,setFilter]=useState(''),[state,setState]=useState({}),[retry,setRetry]=useState(0);
  useEffect(()=>{let active=true;setState({});setFilter('');
    api('movies',undefined,{q:query}).then(result=>{if(active)setState(result)}).catch(e=>{if(active)setState({error:e.message})});
    return ()=>{active=false};
  },[query,retry]);
  const films=state.films || [], tags=[...new Set(films.flatMap(f=>f.tags))].sort();
  const visible=films.filter(f=>!filter || f.tags.includes(filter));
  return <section><h2>Discover films</h2><form className="filters" onSubmit={e=>{e.preventDefault();setQuery(text.trim())}}>
    <label>Search by title<input type="search" value={text} onChange={e=>setText(e.target.value)} maxLength="100"/></label><button>Search</button>
    <label>Genre<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All</option>{tags.map(t=><option key={t}>{t}</option>)}</select></label></form>
    {state.error?<p role="alert">{state.error} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p>:!state.films?<p role="status">Loading films…</p>:!visible.length?<p>No matching films. Try another title or filter.</p>:null}
    <div className="grid">{visible.map(f=>{const added=nominees.some(n=>n.movie_id===f.id);return <article key={f.id}>
      {f.poster?<img className="poster" src={f.poster} alt="" loading="lazy"/>:<div className="poster blank">Poster unavailable</div>}
      <small>{f.year} · {filter || f.tags.join(', ')}</small><h3>{f.title}</h3><details><summary>Synopsis</summary><p>{f.description || 'No synopsis available.'}</p>{f.url&&<a href={f.url} target="_blank" rel="noreferrer">View on Apple TV</a>}</details>
      <button disabled={busy||added} onClick={()=>nominate(f.id)}>{added?'Nominated':'Nominate'}</button></article>})}</div>
    {state.source && <p className="credit">{state.source==='TMDB'?'This product uses the TMDB API but is not endorsed or certified by TMDB.':'Film data from the Apple Top Movies charts for Saudi Arabia, the US and the UK.'}</p>}</section>
}
