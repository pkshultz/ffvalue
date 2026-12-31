import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp, useSession } from './lib/app'
import { supabase } from './lib/supabase'
import { Loading, Problem } from './components/ui'
import Welcome from './pages/Welcome'
import NewPassword from './pages/NewPassword'
import Dashboard from './pages/Dashboard'
import Activity from './pages/Activity'
import Compare from './pages/Compare'
import Community from './pages/Community'
import Member from './pages/Member'
import Profile from './pages/Profile'
import Privacy from './pages/Privacy'

export default function App() {
  // The privacy page is readable by everyone, signed in or not.
  return <Routes><Route path="/privacy" element={<Privacy />} /><Route path="*" element={<Main />} /></Routes>
}

function Main() {
  const { session, recovering, doneRecovering } = useSession()
  return <>
    {session === undefined ? <main><Loading /></main>
      : recovering ? <NewPassword onDone={doneRecovering} />
      : !session ? <Welcome />
      : <AppProvider key={session.user.id} userId={session.user.id} fallback={e => <main>{e ? <><Problem>{e}</Problem><button type="button" onClick={() => supabase.auth.signOut()}>Sign out</button></> : <Loading />}</main>}><SignedIn /></AppProvider>}
  </>
}

function SignedIn() {
  const { me } = useApp()
  const ready = me.memberships.some(m => m.is_primary)
  const page = (el: React.ReactNode) => ready ? el : <Navigate to="/profile" replace />
  return <>
    <header className="bar">
      <NavLink to="/" className="brand"><img src="/favicon.svg" alt="" width="26" height="26" />FF Value</NavLink>
      <nav aria-label="Main">
        {ready && <><NavLink to="/" end>My value</NavLink><NavLink to="/activity">Activity</NavLink><NavLink to="/compare">Compare</NavLink><NavLink to="/community">Community</NavLink></>}
        <NavLink to="/profile">Profile</NavLink>
      </nav>
      <button type="button" className="quiet" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </header>
    <main>
      <Routes>
        <Route path="/" element={page(<Dashboard />)} />
        <Route path="/activity" element={page(<Activity />)} />
        <Route path="/compare" element={page(<Compare />)} />
        <Route path="/community" element={page(<Community />)} />
        <Route path="/community/:handle" element={page(<Member />)} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer><Link to="/privacy">Privacy</Link></footer>
    </main>
  </>
}
