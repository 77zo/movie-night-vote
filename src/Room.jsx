import React,{useEffect,useState} from 'react';
import {useParams} from 'react-router-dom';
import {api} from './api';
import Catalog from './Catalog';
export default function Room({user}){
  const {code}=useParams();const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[network,setNetwork]=useState('');
  useEffect(()=>{let alive=true;
    async function poll(){try{const d=await api('room',undefined,{code});if(alive){setData(d);setNetwork('')}}catch(e){if(alive)setNetwork(e.message)}}
    poll();const timer=setInterval(poll,3500);return()=>{alive=false;clearInterval(timer)};
  },[code]);
  async function act(op,extra={}){setBusy(true);setError('');try{await api(op,{code,round:data.room.round_no,...extra});setData(await api('room',undefined,{code}));}catch(e){setError(e.message)}finally{setBusy(false)}}
  if(!data)return <p role="status">{network || 'Opening room…'}</p>;
  const {room,nominees,myVote,memberCount}=data,host=Number(room.host)===Number(user.id),closed=room.phase==='closed';
  const leaders=closed?nominees.filter(n=>Number(n.total)===Number(nominees[0].total)):[];
  return <><header className="marquee"><small>ROUND {room.round_no} · {memberCount} MEMBERS</small><h1>{room.title}</h1><p>Invitation code <strong>{code}</strong></p></header>
  {(error||network)&&<p role="alert">{error||network}</p>}
  <section className="ballot"><div className="row"><h2>{closed?'Results':room.phase==='voting'?'Cast your vote':'Room shortlist'}</h2>{host&&<div>
  {room.phase==='nominating'&&<button disabled={busy||nominees.length<2} onClick={()=>act('open')}>Open voting</button>}
  {room.phase==='voting'&&<button disabled={busy} onClick={()=>act('close')}>Close voting</button>}
  {closed&&leaders.length>1&&<button disabled={busy} onClick={()=>act('runoff')}>Start runoff</button>}</div>}</div>
  {room.phase==='nominating'&&<p>Nominate at least two films to open the ballot.</p>}
  {closed&&<p className="result">{leaders.length===1?'Tonight’s film: '+leaders[0].title:'Tied for first: '+leaders.map(n=>n.title).join(' / ')}</p>}
  <ul>{nominees.map(n=><li key={n.id}><strong>{n.title}</strong>{room.phase==='voting'?<button disabled={busy} aria-pressed={Number(myVote)===Number(n.id)} onClick={()=>act('vote',{nominee:n.id})}>{Number(myVote)===Number(n.id)?'Your vote':'Vote'}</button>:closed?<b>{n.total} votes</b>:null}</li>)}</ul></section>
  {room.phase==='nominating'&&<Catalog nominate={movie=>act('nominate',{movie})} nominees={nominees} busy={busy}/>}</>;
}
