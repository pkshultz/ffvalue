import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { isLocal, supabase } from '../lib/supabase'
import { friendly, must, useLoad } from '../lib/useLoad'
import { cpp } from '../lib/format'
import { Code, Field, Problem } from '../components/ui'

type Mode = 'signin' | 'signup' | 'forgot'

export default function Welcome() {
  const [mode, setMode] = useState<Mode>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const programs = useLoad(async () => must(await supabase.from('programs').select('id, name, airline, cents_per_point').order('cents_per_point', { ascending: false })), [])

  const run = async (action: () => Promise<{ error: unknown }>, done?: string) => {
    setBusy(true); setError(null); setNotice(null)
    const { error } = await action()
    setBusy(false)
    if (error) setError(friendly(error))
    else if (done) setNotice(done)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'signin') return run(() => supabase.auth.signInWithPassword({ email, password }))
    if (mode === 'forgot') return run(() => supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin }), 'If that address has an account, a reset link is on its way.')
    return run(async () => {
      const res = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } })
      if (!res.error && !res.data.session) setNotice('Check your email for a link to finish signing up.')
      return res
    })
  }
  const swap = (m: Mode) => { setMode(m); setError(null); setNotice(null) }

  return (
    <div className="welcome">
      <section className="pitch">
        <p className="brand"><img src="/favicon.svg" alt="" width="30" height="30" />FF Value</p>
        <h1>Is your airline loyalty paying you back?</h1>
        <p>Log your flights, card spending and the perks you used. See what your program returned in dollars after card fees, and what the same year would have earned you at five other airlines.</p>
        <table>
          <caption>What one point is worth to start with. You can set your own value.</caption>
          <tbody>{programs.data?.map(p => <tr key={p.id}><td><Code id={p.id} /></td><th scope="row">{p.airline} {p.name}</th><td className="n">{cpp(p.cents_per_point)}</td></tr>)}</tbody>
        </table>
        {programs.error && <Problem>{programs.error}</Problem>}
      </section>
      <section className="signin">
        <h2>{{ signin: 'Sign in', signup: 'Create your account', forgot: 'Reset your password' }[mode]}</h2>
        <form onSubmit={submit}>
          <Field label="Email">{id => <input id={id} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />}</Field>
          {mode !== 'forgot' && <Field label="Password" hint={mode === 'signup' ? 'At least 8 characters.' : undefined}>{id => <input id={id} type="password" minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required value={password} onChange={e => setPassword(e.target.value)} />}</Field>}
          {error && <Problem>{error}</Problem>}
          {notice && <p className="notice" role="status">{notice}</p>}
          <button className="primary" disabled={busy}>{{ signin: 'Sign in', signup: 'Create account', forgot: 'Send reset link' }[mode]}</button>
        </form>
        {mode === 'signup' && <p className="hint">Your activity is private unless you choose to share your totals. <Link to="/privacy">How we handle your data</Link></p>}
        <p className="swap">
          {mode !== 'signin' && <button type="button" className="link" onClick={() => swap('signin')}>Sign in instead</button>}
          {mode !== 'signup' && <button type="button" className="link" onClick={() => swap('signup')}>Create an account</button>}
          {mode === 'signin' && <button type="button" className="link" onClick={() => swap('forgot')}>Forgot password?</button>}
        </p>
        {isLocal && <div className="demo"><p>Running locally with sample data.</p><button type="button" disabled={busy} onClick={() => run(() => supabase.auth.signInWithPassword({ email: 'demo@ffvalue.test', password: 'fly-the-demo' }))}>Open the demo account</button></div>}
      </section>
    </div>
  )
}
