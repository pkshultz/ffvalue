import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/app'
import { friendly, must, useLoad } from '../lib/useLoad'
import type { Database } from '../lib/database.types'
import { cpp, num, pct, usd } from '../lib/format'
import { Code, Loading, PeriodPicker, Problem, SPLIT, ValueSplit, type Period } from '../components/ui'

type ValueRow = Database['public']['Functions']['my_value']['Returns'][number]

export default function Dashboard() {
  const { me, programs, benefits, grants, reloadMe } = useApp()
  const [period, setPeriod] = useState<Period>('past')
  const [saveError, setSaveError] = useState<string | null>(null)
  const primary = me.memberships.find(m => m.is_primary)!
  const program = programs.find(p => p.id === primary.program_id)!

  const { data, error, reload } = useLoad(async () => {
    const [value, compare, redemptions, spend, flights, uses] = await Promise.all([
      supabase.rpc('my_value', { p_period: period }),
      supabase.rpc('compare_programs', { p_period: period }),
      supabase.from('redemptions').select('program_id, points_used, cash_price, taxes_paid'),
      supabase.from('card_spend').select('amount, occurred_on'),
      supabase.from('flights').select('amount, occurred_on').not('card_id', 'is', null),
      supabase.from('benefit_uses').select('benefit_id, program_id, occurred_on'),
    ])
    return { period, value: must(value), compare: must(compare), redemptions: must(redemptions), charges: [...must(spend), ...must(flights)], uses: must(uses) }
  }, [period])
  if (error) return <Problem>{error}</Problem>
  if (!data) return <Loading />

  const inPeriod = (d: string) => {
    const t = new Date(d + 'T00:00').getTime(), now = new Date(); now.setHours(0, 0, 0, 0)
    const edge = new Date(now); edge.setFullYear(now.getFullYear() + (period === 'past' ? -1 : 1))
    return period === 'past' ? t > edge.getTime() && t <= now.getTime() : t > now.getTime() && t <= edge.getTime()
  }
  const sum = (f: (r: ValueRow) => number) => data.value.reduce((s, r) => s + f(r), 0)
  const flying = sum(r => r.flight_points * r.cents_per_point / 100)
  const card = sum(r => r.card_points * r.cents_per_point / 100)
  const perks = sum(r => r.benefits_value), fees = sum(r => r.card_fees), net = sum(r => r.net_value)
  const spent = sum(r => r.flight_spend + r.card_spend)
  const empty = spent === 0 && perks === 0

  const heading = <div className="heading"><h1>{period === 'past' ? 'What your loyalty returned' : 'What your plans would return'}</h1><PeriodPicker value={period} onChange={setPeriod} /></div>
  if (empty) return <>{heading}<div className="empty"><h2>{period === 'past' ? 'Nothing logged in the last 12 months' : 'Nothing planned yet'}</h2>
    <p>{period === 'past' ? 'Add a few flights and card spending to see what your program is worth.' : 'Add trips with a future date to see what they would earn, and whether another program would pay more.'}</p>
    <Link className="button primary" to="/activity">Add activity</Link></div></>

  // The primary program's own row, compared with the best alternative.
  const mine = data.compare.find(c => c.program_id === program.id)!
  const best = data.compare.find(c => c.program_id !== program.id)!
  const gap = best.net_value - mine.net_value
  const bestName = programs.find(p => p.id === best.program_id)!.name

  const redeemed = data.redemptions.filter(r => r.program_id === program.id)
  const points = redeemed.reduce((s, r) => s + r.points_used, 0)
  const myRate = points ? 100 * redeemed.reduce((s, r) => s + r.cash_price - r.taxes_paid, 0) / points : null
  const rateNow = mine.cents_per_point

  const charged = data.charges.filter(c => inPeriod(c.occurred_on)).reduce((s, c) => s + c.amount, 0)
  const cashback = charged * 0.02

  const used = new Set(data.uses.filter(u => inPeriod(u.occurred_on)).map(u => u.benefit_id))
  const unused = benefits.filter(b => !used.has(b.id) && grants.some(g => g.benefit_id === b.id &&
    (g.card_id ? me.cardIds.includes(g.card_id) : g.program_id === primary.program_id && g.min_level! <= primary.level)))

  const adoptRate = async (rate: number | null) => {
    const res = rate === null
      ? await supabase.from('user_valuations').delete().eq('program_id', program.id)
      : await supabase.from('user_valuations').upsert({ program_id: program.id, cents_per_point: Number(rate.toFixed(3)) })
    if (res.error) setSaveError(friendly(res.error)); else { setSaveError(null); reload(); reloadMe() }
  }
  const hasOwnRate = me.valuations.some(v => v.program_id === program.id)

  return <>
    {heading}
    <section className="result">
      <div>
        <p className="hero">{usd(net)}</p>
        <p className="lede">{net >= 0 ? 'net value after card fees' : 'net loss after card fees'}{spent > 0 && <>, or <strong>{pct(100 * net / spent)} back</strong> on {usd(spent)} of {period === 'past' ? '' : 'planned '}flights and card spending</>}.</p>
        <ValueSplit parts={[
          { name: 'Points from flying', value: flying, color: SPLIT.flying[0], ink: SPLIT.flying[1] },
          { name: 'Points from cards', value: card, color: SPLIT.card[0], ink: SPLIT.card[1] },
          { name: 'Benefits used', value: perks, color: SPLIT.benefits[0], ink: SPLIT.benefits[1] }]} />
      </div>
      <table className="sum">
        <caption>How that adds up</caption>
        <tbody>
          <tr><th scope="row">Points from flying</th><td className="n muted">{num(sum(r => r.flight_points))} pts</td><td className="n">{usd(flying)}</td></tr>
          <tr><th scope="row">Points from cards</th><td className="n muted">{num(sum(r => r.card_points))} pts</td><td className="n">{usd(card)}</td></tr>
          <tr><th scope="row">Benefits used</th><td /><td className="n">{usd(perks)}</td></tr>
          <tr><th scope="row">Card annual fees</th><td /><td className="n">{usd(-fees)}</td></tr>
        </tbody>
        <tfoot><tr><th scope="row">Net value</th><td /><td className="n">{usd(net)}</td></tr></tfoot>
      </table>
    </section>

    {data.value.filter(r => r.net_value !== 0).length > 1 && <section><h2>By program</h2><div className="scroll"><table>
      <thead><tr><th>Program</th><th className="n">Points earned</th><th className="n">Benefits</th><th className="n">Fees</th><th className="n">Net value</th></tr></thead>
      <tbody>{data.value.filter(r => r.net_value !== 0).map(r => <tr key={r.program_id}><th scope="row"><Code id={r.program_id} /> {r.tier_name}</th><td className="n">{num(r.flight_points + r.card_points)}</td><td className="n">{usd(r.benefits_value)}</td><td className="n">{usd(r.card_fees)}</td><td className="n">{usd(r.net_value)}</td></tr>)}</tbody>
    </table></div></section>}

    <section>
      <h2>What to look at</h2>
      <div className="findings">
        <article>
          <h3>{gap <= 0 ? `${program.name} is your best fit` : gap < Math.max(100, Math.abs(mine.net_value) * 0.1) ? `${program.name} is about as good as any` : `${bestName} would pay ${usd(gap)} more`}</h3>
          <p>{gap <= 0 ? `The runner-up, ${bestName}, would return ${usd(-gap)} less for the same activity.` : `The same activity would be worth ${usd(mine.net_value)} in ${program.name} and ${usd(best.net_value)} in ${bestName}, if they matched your status.`}</p>
          <Link to="/compare">Compare all six programs</Link>
        </article>
        <article>
          <h3>{myRate ? `You redeem at ${cpp(myRate)} a point` : 'Log a redemption to test the point value'}</h3>
          <p>{myRate ? `That’s from ${redeemed.length} logged ${redeemed.length === 1 ? 'redemption' : 'redemptions'}. FF Value currently counts ${program.name} ${program.currency_name} at ${cpp(rateNow)}${hasOwnRate ? ', your own rate' : ''}.` : `Points are counted at ${cpp(rateNow)} each. Your own award bookings show whether you really get that.`}</p>
          {hasOwnRate ? <button type="button" className="link" onClick={() => adoptRate(null)}>Go back to the standard rate</button>
            : myRate ? <button type="button" className="link" onClick={() => adoptRate(myRate)}>Use my rate instead</button> : <Link to="/activity">Log a redemption</Link>}
          {saveError && <Problem>{saveError}</Problem>}
        </article>
        {charged > 0 && <article>
          <h3>{card >= cashback ? `Your card points beat 2% cash back by ${usd(card - cashback)}` : `A 2% cash-back card would earn ${usd(cashback - card)} more`}</h3>
          <p>On {usd(charged)} charged, your points are worth {usd(card)}. A no-fee 2% card would return {usd(cashback)}. Your airline card’s perks have to make up {card >= cashback ? 'only its' : 'that gap and its'} {usd(fees)} in fees.</p>
        </article>}
        {unused.length > 0 && <article>
          <h3>{unused.length} {unused.length === 1 ? 'benefit' : 'benefits'} you haven’t logged</h3>
          <p>Your status and cards include {unused.slice(0, 4).map(b => b.name.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())).join(', ')}{unused.length > 4 ? ' and more' : ''}.</p>
          <Link to="/activity?add=benefit">Log a benefit</Link>
        </article>}
      </div>
    </section>
  </>
}
