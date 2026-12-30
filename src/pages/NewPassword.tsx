import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { friendly } from '../lib/useLoad'
import { Field, Problem } from '../components/ui'

export default function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const save = async (e: FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) setError(friendly(error)); else onDone()
  }
  return <main className="narrow"><h1>Choose a new password</h1><form onSubmit={save}>
    <Field label="New password" hint="At least 8 characters.">{id => <input id={id} type="password" minLength={8} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />}</Field>
    {error && <Problem>{error}</Problem>}
    <button className="primary">Save password</button></form></main>
}
