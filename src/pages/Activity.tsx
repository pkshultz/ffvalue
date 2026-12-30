import { useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/app'
import { friendly, must, useLoad } from '../lib/useLoad'
import { CATEGORIES, FARES, cpp, day, num, today, usd } from '../lib/format'
import type { Tables } from '../lib/database.types'
import { Code, Field, Loading, Problem, Segmented } from '../components/ui'

type Kind = 'flight' | 'spend' | 'benefit' | 'redemption'
const TABLE = { flight: 'flights', spend: 'card_spend', benefit: 'benefit_uses', redemption: 'redemptions' } as const
type Item =
  | { kind: 'flight'; row: Tables<'flights'> } | { kind: 'spend'; row: Tables<'card_spend'> }
  | { kind: 'benefit'; row: Tables<'benefit_uses'> } | { kind: 'redemption'; row: Tables<'redemptions'> }

export default function Activity() {
  const [params] = useSearchParams()
  const start = params.get('add')
  const [kind, setKind] = useState<Kind>(start && start in TABLE ? start as Kind : 'flight')
  const [editing, setEditing] = useState<Item | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [limit, setLimit] = useState(30)
  const formRef = useRef<HTMLElement>(null)
  const { data, error: loadError, reload } = useLoad(async () => {
    const [f, s, b, r] = await Promise.all([
      supabase.from('flights').select('*'), supabase.from('card_spend').select('*'),
      supabase.from('benefit_uses').select('*'), supabase.from('redemptions').select('*')])
    const items: Item[] = [
      ...must(f).map(row => ({ kind: 'flight' as const, row })), ...must(s).map(row => ({ kind: 'spend' as const, row })),
      ...must(b).map(row => ({ kind: 'benefit' as const, row })), ...must(r).map(row => ({ kind: 'redemption' as const, row }))]
    return items.sort((a, z) => z.row.occurred_on.localeCompare(a.row.occurred_on))
  }, [])

  const finish = (text: string) => { setEditing(null); setError(null); setMessage(text); reload() }
  const remove = async (item: Item) => {
    const { error } = await supabase.from(TABLE[item.kind]).delete().eq('id', item.row.id)
    if (error) setError(friendly(error)); else finish('Deleted')
  }
  const edit = (item: Item) => { setKind(item.kind); setEditing(item); setMessage(''); formRef.current?.scrollIntoView({ block: 'start' }) }
  const now = today()
  const upcoming = data?.filter(i => i.row.occurred_on > now).reverse() ?? [], past = data?.filter(i => i.row.occurred_on <= now) ?? []
  const props = { editing, onSaved: finish, onError: setError }

  return <>
    <div className="heading"><h1>Activity</h1></div>
    <section className="panel" ref={formRef}>
      <Segmented label="What to add" value={kind} onChange={k => { setKind(k); setEditing(null); setError(null); setMessage('') }} options={[['flight', 'Flight'], ['spend', 'Card spending'], ['benefit', 'Benefits used'], ['redemption', 'Points redeemed']]} />
      <p className="muted">Use a future date for anything you’re planning. It shows up under “Next 12 months”.</p>
      {kind === 'flight' && <FlightForm key={editing?.row.id ?? 'new'} {...props} />}
      {kind === 'spend' && <SpendForm key={editing?.row.id ?? 'new'} {...props} />}
      {kind === 'benefit' && <BenefitForm key={editing?.row.id ?? 'new'} {...props} />}
      {kind === 'redemption' && <RedemptionForm key={editing?.row.id ?? 'new'} {...props} />}
      {editing && <button type="button" className="link" onClick={() => setEditing(null)}>Stop editing</button>}
      {error && <Problem>{error}</Problem>}
      <p role="status" className="ok">{message}</p>
    </section>
    {loadError && <Problem>{loadError}</Problem>}
    {!data && !loadError && <Loading />}
    {upcoming.length > 0 && <section><h2>Upcoming</h2><List items={upcoming} onEdit={edit} onRemove={remove} /></section>}
    {data && <section><h2>Past</h2>{past.length ? <List items={past.slice(0, limit)} onEdit={edit} onRemove={remove} /> : <p className="muted">Nothing logged yet.</p>}
      {past.length > limit && <button type="button" onClick={() => setLimit(l => l + 50)}>Show more ({past.length - limit} left)</button>}</section>}
  </>
}

function List({ items, onEdit, onRemove }: { items: Item[]; onEdit: (i: Item) => void; onRemove: (i: Item) => void }) {
  const { cards, benefits } = useApp()
  const [confirming, setConfirming] = useState<string | null>(null)
  const card = (id: string | null) => cards.find(c => c.id === id)
  const describe = (i: Item): [string, string, string, string] => {
    switch (i.kind) {
      case 'flight': return [i.row.program_id, `${i.row.origin} to ${i.row.destination}`, FARES[i.row.fare_class as keyof typeof FARES] + (i.row.card_id ? `, paid with ${card(i.row.card_id)!.name}` : '') + (i.row.points_posted != null ? `, ${num(i.row.points_posted)} points posted` : ''), usd(i.row.amount)]
      case 'spend': return [card(i.row.card_id)!.program_id, CATEGORIES[i.row.category as keyof typeof CATEGORIES], card(i.row.card_id)!.name, usd(i.row.amount)]
      case 'benefit': { const b = benefits.find(x => x.id === i.row.benefit_id)!; return [i.row.program_id, b.name, b.unit === 'dollar' ? 'Benefit used' : `Benefit used, ${i.row.quantity} × ${usd(i.row.unit_value)}`, `+${usd(i.row.quantity * i.row.unit_value)}`] }
      case 'redemption': return [i.row.program_id, i.row.description, `${num(i.row.points_used)} points redeemed at ${cpp(100 * (i.row.cash_price - i.row.taxes_paid) / i.row.points_used)} each`, `${usd(i.row.cash_price)} ticket`]
    }
  }
  return <ul className="ledger">{items.map(i => {
    const [code, title, detail, amount] = describe(i)
    return <li key={i.row.id}>
      <Code id={code} /><div className="what"><strong>{title}</strong><span className="muted">{day(i.row.occurred_on)}. {detail}</span></div><span className="n">{amount}</span>
      <span className="acts"><button type="button" className="link" aria-label={`Edit ${title}`} onClick={() => onEdit(i)}>Edit</button>
        {confirming === i.row.id ? <button type="button" className="link bad" onClick={() => { setConfirming(null); onRemove(i) }}>Confirm delete</button>
          : <button type="button" className="link" aria-label={`Delete ${title}`} onClick={() => setConfirming(i.row.id)}>Delete</button>}</span>
    </li>})}</ul>
}

type FormProps = { editing: Item | null; onSaved: (text: string) => void; onError: (e: string | null) => void }

// Shared behavior: read the form, save it, report back.
function useSave({ onSaved, onError }: FormProps) {
  const [busy, setBusy] = useState(false)
  const save = (run: (get: (name: string) => string) => PromiseLike<{ error: unknown }>, text: string) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget, values = new FormData(form)
    setBusy(true)
    const { error } = await run(name => String(values.get(name) ?? '').trim())
    setBusy(false)
    if (error) onError(friendly(error)); else onSaved(text)
  }
  return { busy, save }
}
function useDefaults() {
  const { me, cards } = useApp()
  return { primary: me.memberships.find(m => m.is_primary)!.program_id, myCards: cards.filter(c => me.cardIds.includes(c.id)) }
}
const DateField = ({ value }: { value?: string }) => <Field label="Date">{id => <input id={id} name="date" type="date" required defaultValue={value ?? today()} />}</Field>
function ProgramField({ value, onChange }: { value: string; onChange?: (v: string) => void }) {
  const { programs } = useApp()
  return <Field label="Program credited">{id => <select id={id} name="program" defaultValue={value} onChange={e => onChange?.(e.target.value)}>{programs.map(p => <option key={p.id} value={p.id}>{p.airline} {p.name}</option>)}</select>}</Field>
}
const Money = ({ name, label, value, hint, required = true }: { name: string; label: string; value?: number; hint?: string; required?: boolean }) =>
  <Field label={label} hint={hint}>{id => <input id={id} name={name} type="number" inputMode="decimal" min={required ? '0.01' : '0'} step="0.01" required={required} defaultValue={value} />}</Field>

function FlightForm(props: FormProps) {
  const { primary, myCards } = useDefaults()
  const { busy, save } = useSave(props)
  const row = props.editing?.kind === 'flight' ? props.editing.row : null
  return <form onSubmit={save(get => {
    const v = { program_id: get('program'), occurred_on: get('date'), origin: get('origin').toUpperCase(), destination: get('destination').toUpperCase(), fare_class: get('fare'), amount: Number(get('amount')), card_id: get('card') || null, points_posted: get('posted') ? Number(get('posted')) : null }
    return row ? supabase.from('flights').update(v).eq('id', row.id) : supabase.from('flights').insert(v)
  }, row ? 'Flight updated' : 'Flight added')}>
    <div className="grid-form">
      <ProgramField value={row?.program_id ?? primary} /><DateField value={row?.occurred_on} />
      <Field label="From">{id => <input id={id} name="origin" required pattern="[A-Za-z]{3}" maxLength={3} title="A 3-letter airport code" className="caps" defaultValue={row?.origin} />}</Field>
      <Field label="To">{id => <input id={id} name="destination" required pattern="[A-Za-z]{3}" maxLength={3} title="A 3-letter airport code" className="caps" defaultValue={row?.destination} />}</Field>
      <Field label="Cabin">{id => <select id={id} name="fare" defaultValue={row?.fare_class ?? 'main'}>{Object.entries(FARES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>}</Field>
      <Money name="amount" label="Fare before taxes ($)" value={row?.amount} hint="Programs award points on this part." />
      <Field label="Paid with">{id => <select id={id} name="card" defaultValue={row?.card_id ?? myCards[0]?.id ?? ''}><option value="">Another way</option>{myCards.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
      <Field label="Points posted (optional)" hint="From your statement, without card points. Replaces our estimate.">{id => <input id={id} name="posted" type="number" min="0" step="1" defaultValue={row?.points_posted ?? ''} />}</Field>
    </div>
    <button className="primary" disabled={busy}>{row ? 'Save flight' : 'Add flight'}</button>
  </form>
}

function SpendForm(props: FormProps) {
  const { myCards } = useDefaults()
  const { busy, save } = useSave(props)
  const row = props.editing?.kind === 'spend' ? props.editing.row : null
  if (!myCards.length) return <p>Add an airline card on your Profile page first.</p>
  return <form onSubmit={save(get => {
    const v = { card_id: get('card'), occurred_on: get('date'), category: get('category'), amount: Number(get('amount')) }
    return row ? supabase.from('card_spend').update(v).eq('id', row.id) : supabase.from('card_spend').insert(v)
  }, row ? 'Spending updated' : 'Spending added')}>
    <div className="grid-form">
      <Field label="Card">{id => <select id={id} name="card" defaultValue={row?.card_id}>{myCards.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
      <DateField value={row?.occurred_on} />
      <Field label="Category">{id => <select id={id} name="category" defaultValue={row?.category ?? 'dining'}>{Object.entries(CATEGORIES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>}</Field>
      <Money name="amount" label="Amount ($)" value={row?.amount} hint="A monthly or yearly total is fine. Leave out tickets you logged as flights." />
    </div>
    <button className="primary" disabled={busy}>{row ? 'Save spending' : 'Add spending'}</button>
  </form>
}

function RedemptionForm(props: FormProps) {
  const { primary } = useDefaults()
  const { busy, save } = useSave(props)
  const row = props.editing?.kind === 'redemption' ? props.editing.row : null
  return <form onSubmit={save(get => {
    const v = { program_id: get('program'), occurred_on: get('date'), description: get('description'), points_used: Number(get('points')), cash_price: Number(get('cash')), taxes_paid: Number(get('taxes') || 0) }
    return row ? supabase.from('redemptions').update(v).eq('id', row.id) : supabase.from('redemptions').insert(v)
  }, row ? 'Redemption updated' : 'Redemption added')}>
    <p className="muted">Redemptions show what your points are really worth. They don’t add to your total, because the points were counted when you earned them.</p>
    <div className="grid-form">
      <ProgramField value={row?.program_id ?? primary} /><DateField value={row?.occurred_on} />
      <Field label="What you booked">{id => <input id={id} name="description" required maxLength={80} defaultValue={row?.description} />}</Field>
      <Field label="Points used">{id => <input id={id} name="points" type="number" min="1" step="1" required defaultValue={row?.points_used} />}</Field>
      <Money name="cash" label="Cash price instead ($)" value={row?.cash_price} hint="What you would really have paid." />
      <Money name="taxes" label="Taxes and fees paid ($)" value={row?.taxes_paid} required={false} />
    </div>
    <button className="primary" disabled={busy}>{row ? 'Save redemption' : 'Add redemption'}</button>
  </form>
}

function BenefitForm(props: FormProps) {
  const { me, benefits, grants } = useApp()
  const { primary } = useDefaults()
  const { busy, save } = useSave(props)
  const row = props.editing?.kind === 'benefit' ? props.editing.row : null
  const [program, setProgram] = useState(row?.program_id ?? primary)
  const [all, setAll] = useState(false)
  const [picked, setPicked] = useState<Record<string, { quantity: string; value: string }>>(row ? { [row.benefit_id]: { quantity: String(row.quantity), value: String(row.unit_value) } } : {})
  const { cards } = useApp()
  const level = me.memberships.find(m => m.program_id === program)?.level ?? 0
  const included = benefits.filter(b => grants.some(g => g.benefit_id === b.id && (g.card_id
    ? me.cardIds.includes(g.card_id) && cards.find(c => c.id === g.card_id)!.program_id === program
    : g.program_id === program && g.min_level! <= level)))
  const list = row ? benefits.filter(b => b.id === row.benefit_id) : all || !included.length ? benefits : included
  const chosen = Object.entries(picked).filter(([id]) => list.some(b => b.id === id))
  const total = chosen.reduce((s, [, v]) => s + Number(v.quantity) * Number(v.value), 0)

  return <form onSubmit={save(get => {
    const rows = chosen.map(([benefit_id, v]) => ({ program_id: program, benefit_id, occurred_on: get('date'), quantity: Number(v.quantity), unit_value: Number(v.value) }))
    // One request, so a batch saves completely or not at all.
    return row ? supabase.from('benefit_uses').update(rows[0]).eq('id', row.id) : supabase.from('benefit_uses').insert(rows)
  }, row ? 'Benefit updated' : 'Benefits added')}>
    <div className="grid-form"><ProgramField value={program} onChange={setProgram} /><DateField value={row?.occurred_on} /></div>
    <fieldset><legend>{row || all || !included.length ? 'Benefit used' : 'Which did you use? These come with your status and cards.'}</legend>
      <ul className="picks">{list.map(b => {
        const p = picked[b.id]
        const set = (v: Partial<{ quantity: string; value: string }>) => setPicked({ ...picked, [b.id]: { ...p, ...v } })
        return <li key={b.id}>
          <label className="check"><input type="checkbox" checked={!!p} disabled={!!row} onChange={e => { const next = { ...picked }; if (e.target.checked) next[b.id] = { quantity: '1', value: String(b.default_value) }; else delete next[b.id]; setPicked(next) }} /><span>{b.name}<small>{b.description}</small></span></label>
          {p && <div className="pick-inputs">
            <label>{b.unit === 'dollar' ? 'Dollars' : 'How many'}<input type="number" min={b.unit === 'dollar' ? '0.01' : '1'} step={b.unit === 'dollar' ? '0.01' : '1'} max="5000" required value={p.quantity} onChange={e => set({ quantity: e.target.value })} /></label>
            {b.unit !== 'dollar' && <label>$ per {b.unit.split(',')[0]}<input type="number" min="0" max="5000" step="0.01" required value={p.value} onChange={e => set({ value: e.target.value })} /></label>}
          </div>}
        </li>})}</ul>
      {!row && included.length > 0 && <button type="button" className="link" onClick={() => setAll(a => !a)}>{all ? 'Show only what I’m entitled to' : 'Show every benefit'}</button>}
    </fieldset>
    <button className="primary" disabled={busy || !chosen.length}>{row ? 'Save benefit' : chosen.length ? `Add ${chosen.length} ${chosen.length === 1 ? 'benefit' : 'benefits'} worth ${usd(total)}` : 'Add benefits'}</button>
  </form>
}
