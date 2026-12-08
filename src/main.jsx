import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {HashRouter,Routes,Route,Link,Navigate,useNavigate,useLocation,useParams} from 'react-router-dom';
import Room from './Room';
import {api} from './api';
import './style.css';

function Entry({onUser}){
  const [register,setRegister]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setBusy(true);setError('');
    try{onUser(await api(register?'register':'login',Object.fromEntries(new FormData(e.target))))}catch(err){setError(err.message)}finally{setBusy(false)}}
  return <div className="entry"><header className="cover"><div className="reel" aria-hidden="true">◉</div><small>GROUP SCREENING</small><h1>Movie<br/>Night Vote<span>.</span></h1><p>Build a shortlist with friends.<br/>Pick the film together.</p></header><section className="auth">
  <h2>{register?'Create an account':'Welcome back'}</h2><form onSubmit={submit}>{register&&<label>Your name<input name="name" required maxLength="80" autoComplete="name"/></label>}
  <label>Email<input type="email" name="email" required autoComplete="email"/></label><label>Password<input type="password" name="password" required minLength={register?8:1} autoComplete={register?'new-password':'current-password'}/></label>
  {error&&<p role="alert">{error}</p>}<button disabled={busy}>{register?'Create account':'Sign in'}</button></form>
  <button className="link" onClick={()=>{setRegister(!register);setError('')}}>{register?'Already registered? Sign in':'New here? Create an account'}</button></section></div>;
}
function Lobby({user}){
  const [rooms,setRooms]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);const navigate=useNavigate();
  useEffect(()=>{api('rooms').then(setRooms).catch(e=>setError(e.message))},[]);
  async function submit(e,op){e.preventDefault();setError('');setBusy(true);try{const code=await api(op,Object.fromEntries(new FormData(e.target)));navigate('/room/'+code)}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <><header className="marquee"><small>SCREENING ROOMS</small><h1>Your movie nights<span>.</span></h1><p>Welcome, {user.name}. Start a shortlist or join your friends.</p></header>
  <div className="twocol"><form className="panel" onSubmit={e=>submit(e,'create')}><h2>Host a night</h2><label>Room name<input required name="title" maxLength="100" placeholder="Friday night"/></label><button disabled={busy}>Create room</button></form>
  <form className="panel" onSubmit={e=>submit(e,'join')}><h2>Join friends</h2><label>Invitation code<input required name="code" maxLength="8" minLength="8" placeholder="8-character code"/></label><button disabled={busy}>Join room</button></form></div>
  {error&&<p role="alert">{error}</p>}<h2>My rooms</h2>{rooms===null?<p role="status">Loading rooms…</p>:rooms.length?<ul>{rooms.map(r=><li key={r.code}><Link to={'/room/'+r.code}>{r.title}</Link><small>{r.phase}</small></li>)}</ul>:<p>Your rooms will appear here.</p>}</>;
}
function Profile({user,onUser}){
  const [msg,setMsg]=useState('');
  return <section className="panel narrow"><h1>Profile</h1><p>{user.email}</p><form onSubmit={async e=>{e.preventDefault();try{onUser(await api('profile',Object.fromEntries(new FormData(e.target))));setMsg('Profile saved.')}catch(err){setMsg(err.message)}}}>
  <label>Display name<input name="name" required defaultValue={user.name} maxLength="80"/></label><button>Save profile</button><p role="status">{msg}</p></form></section>;
}
function RoomRoute({user}){const {code}=useParams();return <Room key={code} user={user}/>;}
function App(){
  const [user,setUser]=useState(undefined),[error,setError]=useState('');const location=useLocation();
  useEffect(()=>{api('me').then(setUser).catch(e=>setError(e.message))},[]);
  if(error)return <main><p role="alert">{error}</p><button onClick={()=>window.location.reload()}>Retry</button></main>;
  if(user===undefined)return <main role="status">Opening Movie Night Vote…</main>;
  return <><nav><Link className="brand" to="/">Movie Night Vote<span>.</span></Link>{user&&<><Link to="/">Rooms</Link><Link to="/profile">Profile</Link><button className="link" onClick={async()=>{try{await api('logout',{});setUser(null)}catch(e){setError(e.message)}}}>Sign out</button></>}</nav><main>
  <Routes><Route path="/login" element={user?<Navigate replace to={location.state?.from || '/'}/>:<Entry onUser={setUser}/>}/>
  <Route path="*" element={!user?<Navigate replace to="/login" state={{from:location.pathname}}/>:<Routes><Route index element={<Lobby user={user}/>}/><Route path="profile" element={<Profile user={user} onUser={setUser}/>}/><Route path="room/:code" element={<RoomRoute user={user}/>}/><Route path="*" element={<Navigate replace to="/"/>}/></Routes>}/></Routes>
  </main><footer>CPIT-405 · Motaz Alsayed · Abdulaziz Bukhari · Abdulmalik Aldhahri</footer></>;
}
createRoot(document.getElementById('root')).render(<HashRouter><App/></HashRouter>);
