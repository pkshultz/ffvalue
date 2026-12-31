import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/app'
import { friendly } from '../lib/useLoad'
import { cpp, usd } from '../lib/format'
import { Code, Field, Problem } from '../components/ui'
import { DeleteAccount } from '../components/DeleteAccount'

export default function Profile() {
  const { me, programs, tiers, cards, reloadMe } = useApp()
  const navigate = useNavigate()
  const primary = me.memberships.find(m => m.is_primary)
  const [error, setError] = useState<string | null>(null)
  const [held, setHeld] = useState(me.cardIds)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState({ display_name: me.profile.display_name, handle: me.profile.handle, home_airport: me.profile.home_airport ?? '', is_public: me.profile.is_public })

  const done = (res: { error: unknown }) => { if (res.error) setError(friendly(res.error)); else { setError(null); reloadMe() } return !res.error }
  const setLevel = async (program_id: string, level: number | null) => {
    if (level === null) return done(await supabase.from('memberships').delete().eq('program_id', program_id))
    setBusy(true) // two quick first picks must not both become the main program
    done(await supabase.from('memberships').upsert({ program_id, level, is_primary: primary ? primary.program_id === program_id : true }))
    setBusy(false)
  }
  const makePrimary = async (program_id: string) => {
    if (primary && !done(await supabase.from('memberships').update({ is_primary: false }).eq('program_id', primary.program_id))) return
    done(await supabase.from('memberships').update({ is_primary: true }).eq('program_id', program_id))
  }
  // Show the tick straight away; put it back if the database says no.
  const toggleCard = async (card_id: string, on: boolean) => {
    const flip = (yes: boolean) => setHeld(ids => yes ? [...ids, card_id] : ids.filter(id => id !== card_id))
    flip(on)
    const res = on ? await supabase.from('user_cards').insert({ card_id }) : await supabase.from('user_cards').delete().eq('card_id', card_id)
    if (!done(res)) flip(!on)
  }
  const setRate = async (program_id: string, text: string) => {
    const v = Number(text)
    if (text.trim() === '') return done(await supabase.from('user_valuations').delete().eq('program_id', program_id))
    if (!(v > 0 && v <= 20)) return setError('A point value should be between 0 and 20 cents.')
    done(await supabase.from('user_valuations').upsert({ program_id, cents_per_point: v }))
  }
  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSaved(false)
    setSaved(done(await supabase.from('profiles').update({ ...form, display_name: form.display_name.trim(), home_airport: form.home_airport || null }).eq('id', me.profile.id)))
  }

  return <>
    <div className="heading"><h1>{primary ? 'Profile' : 'Set up your programs'}</h1></div>
    {!primary && <p className="lede">Pick the status you hold in the program you use most. Add others, and your airline cards, if you have them.</p>}
    {error && <Problem>{error}</Problem>}
    <section><h2>Programs</h2><div className="scroll"><table>
      <thead><tr><th>Program</th><th>Your status</th><th>Main program</th><th>Your value per point</th></tr></thead>
      <tbody>{programs.map(p => {
        const m = me.memberships.find(x => x.program_id === p.id), v = me.valuations.find(x => x.program_id === p.id)
        return <tr key={p.id}>
          <th scope="row"><Code id={p.id} /> {p.airline} {p.name}</th>
          <td><select disabled={busy && !primary} aria-label={`${p.name} status`} value={m ? m.level : ''} onChange={e => setLevel(p.id, e.target.value === '' ? null : Number(e.target.value))}>
            <option value="" disabled={m?.is_primary}>Not a member</option>{tiers.filter(t => t.program_id === p.id).map(t => <option key={t.level} value={t.level}>{t.name}</option>)}</select></td>
          <td>{m && <input type="radio" name="primary" aria-label={`Make ${p.name} your main program`} checked={m.is_primary} onChange={() => makePrimary(p.id)} />}</td>
          <td><span className="unit"><input key={v?.cents_per_point ?? 'std'} aria-label={`${p.name} cents per point`} inputMode="decimal" defaultValue={v?.cents_per_point ?? ''} placeholder={String(p.cents_per_point)} onBlur={e => { if (e.target.value !== String(v?.cents_per_point ?? '')) setRate(p.id, e.target.value) }} />¢</span></td>
        </tr>})}</tbody></table></div>
      <p className="muted">Leave a value blank to use the standard one. Standard values sit within the range published by The Points Guy, NerdWallet and One Mile at a Time in late 2026.</p>
    </section>
    <section><h2>Airline cards you hold</h2><p className="muted">Each card’s annual fee counts against your value.</p>
      <div className="cards">{programs.flatMap(p => cards.filter(c => c.program_id === p.id)).map(c => <label key={c.id} className="check"><input type="checkbox" checked={held.includes(c.id)} onChange={e => toggleCard(c.id, e.target.checked)} /><span>{c.name}<small>{c.annual_fee ? `${usd(c.annual_fee)} a year` : 'No annual fee'}{c.confidence === 'estimate' && ', some rates estimated'}</small></span></label>)}</div>
    </section>
    {!primary ? <p className="muted">Choose a status above to continue.</p> : <p><button type="button" className="primary" onClick={() => navigate('/activity')}>Add activity</button></p>}
    <section><h2>Community profile</h2><form className="stack" onSubmit={saveProfile}>
      <div className="grid-form">
        <Field label="Display name">{id => <input id={id} maxLength={40} value={form.display_name} onChange={e => setForm({ ...form, display_name: e.target.value })} />}</Field>
        <Field label="Handle" hint="3 to 20 lowercase letters, numbers or underscores.">{id => <input id={id} required pattern="[a-z0-9_]{3,20}" value={form.handle} onChange={e => setForm({ ...form, handle: e.target.value.toLowerCase() })} />}</Field>
        <Field label="Home airport" hint="Optional, such as ATL.">{id => <input id={id} pattern="[A-Z]{3}" maxLength={3} value={form.home_airport} onChange={e => setForm({ ...form, home_airport: e.target.value.toUpperCase() })} />}</Field>
      </div>
      <label className="check"><input type="checkbox" checked={form.is_public} onChange={e => setForm({ ...form, is_public: e.target.checked })} /><span>Share my totals with other members<small>They see your name, airport, program, status, and yearly totals for spending, points, benefits and fees. They never see individual flights or purchases.</small></span></label>
      <p><button className="primary">Save profile</button> {saved && <span role="status">Saved</span>}</p>
    </form></section>
    {me.valuations.length > 0 && <p className="muted">You’re using your own value for {me.valuations.map(v => `${programs.find(p => p.id === v.program_id)!.name} (${cpp(v.cents_per_point)})`).join(', ')}.</p>}
    <DeleteAccount />
  </>
}
