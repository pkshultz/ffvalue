import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { friendly } from '../lib/useLoad'
import { Field, Problem } from './ui'

export function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remove = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.rpc('delete_account')
    if (error) { setBusy(false); setError(friendly(error)); return }
    // The account no longer exists on the server, so only this browser needs clearing.
    await supabase.auth.signOut({ scope: 'local' })
  }

  return <section><h2>Delete account</h2>
    <p>This permanently deletes your sign-in, profile, cards and all logged activity, and removes you from the community. It can’t be undone.</p>
    {!open ? <p style={{ marginTop: '.8rem' }}><button type="button" onClick={() => setOpen(true)}>Delete my account</button></p>
      : <form onSubmit={remove} style={{ marginTop: '1rem', maxWidth: 360 }}>
        <Field label="Type DELETE to confirm">{id => <input id={id} autoComplete="off" autoFocus value={typed} onChange={e => setTyped(e.target.value)} />}</Field>
        {error && <Problem>{error}</Problem>}
        <p><button className="danger" disabled={busy || typed.trim().toUpperCase() !== 'DELETE'}>Delete forever</button> <button type="button" onClick={() => { setOpen(false); setTyped(''); setError(null) }}>Keep my account</button></p>
      </form>}
  </section>
}
