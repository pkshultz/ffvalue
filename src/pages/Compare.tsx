import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/app'
import { must, useLoad } from '../lib/useLoad'
import { cpp, num, usd } from '../lib/format'
import { Code, Loading, PeriodPicker, Problem, Segmented, You, type Period } from '../components/ui'

export default function Compare() {
  const { me, programs, cards } = useApp()
  const [period, setPeriod] = useState<Period>('past')
  const [status, setStatus] = useState<'matched' | 'earned'>('matched')
  const primary = me.memberships.find(m => m.is_primary)!.program_id
  const { data: rows, error } = useLoad(async () => must(await supabase.rpc('compare_programs', { p_period: period, p_status_mode: status })), [period, status])
  if (error) return <Problem>{error}</Problem>
  if (!rows) return <Loading />

  const name = (id: string) => programs.find(p => p.id === id)!.name
  const mine = rows.find(r => r.program_id === primary)!
  const top = rows[0]
  const lead = top.net_value - mine.net_value
  const close = Math.max(100, Math.abs(mine.net_value) * 0.1)
  const max = Math.max(...rows.map(r => r.net_value), 1), min = Math.min(...rows.map(r => r.net_value), 0)
  const at = (v: number) => 100 * (v - min) / (max - min)
  const nothing = rows.every(r => r.points_value === 0 && r.benefits_value === 0)
  const estimated = cards.filter(c => c.confidence === 'estimate').map(c => c.name)

  return <>
    <div className="heading"><h1>Your year in every program</h1></div>
    <div className="filters">
      <PeriodPicker value={period} onChange={setPeriod} />
      <Segmented label="Status" value={status} onChange={setStatus} options={[['matched', 'Same status everywhere'], ['earned', 'Only status I’d earn']]} />
    </div>
    {nothing ? <div className="empty"><h2>Nothing to compare yet</h2><p>Log activity for this period and it will be replayed in all six programs.</p></div> : <>
      <p className="lede">{lead <= 0 ? <>Staying with <strong>{name(primary)}</strong> pays the most for this activity.</>
        : lead < close ? <><strong>{name(top.program_id)}</strong> comes out {usd(lead)} ahead of {name(primary)}. That’s too close to switch over; small changes in point values would flip it.</>
        : <><strong>{name(top.program_id)}</strong> would return {usd(lead)} more than {name(primary)} for the same activity.</>}</p>
      <figure className="bars">
        <figcaption>Net value after card fees</figcaption>
        {rows.map(r => <div className="bar-row tip" key={r.program_id} tabIndex={0} data-tip={`Points ${usd(r.points_value)} + benefits ${usd(r.benefits_value)} − fees ${usd(r.card_fees)}`}>
          <span className="bar-name"><Code id={r.program_id} /> {name(r.program_id)} {r.program_id === primary && <You />}</span>
          <span className="bar-track"><span className={r.program_id === primary ? 'fill me' : 'fill'} style={{ left: `${Math.min(at(0), at(r.net_value))}%`, width: `${Math.abs(at(r.net_value) - at(0))}%` }} /></span>
          <span className="n bar-value">{usd(r.net_value)}</span>
        </div>)}
      </figure>
      <section><h2>The detail</h2><div className="scroll"><table>
        <thead><tr><th>Program</th><th>Status and card used</th><th className="n">Points</th><th className="n">Per point</th><th className="n">Points value</th><th className="n">Benefits</th><th className="n">Fees</th><th className="n">Net</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.program_id} className={r.program_id === primary ? 'mine' : ''}>
          <th scope="row"><Code id={r.program_id} /> {name(r.program_id)}</th><td>{r.tier_name}<br /><span className="muted">{r.card_names.join(', ') || 'No card'}</span></td>
          <td className="n">{num(r.flight_points + r.card_points)}</td><td className="n">{cpp(r.cents_per_point)}</td><td className="n">{usd(r.points_value)}</td><td className="n">{usd(r.benefits_value)}</td><td className="n">{usd(r.card_fees)}</td><td className="n"><strong>{usd(r.net_value)}</strong></td></tr>)}</tbody>
      </table></div></section>
      <section className="prose"><h2>What this assumes</h2>
        <ul>
          <li>Everything you logged goes into the one program, including flights you credited to another. That’s why your own row can differ from your dashboard.</li>
          <li>You could have flown the same trips, at the same fares, on each airline. Check that it serves your airport.</li>
          <li>{status === 'matched' ? 'Each program gives you the tier at the same level as your current one. Status matches are common but not guaranteed, and usually temporary.' : 'You start with no status anywhere and hold whatever tier this activity would qualify for.'}</li>
          <li>Your cards are swapped for the closest one from that airline, including its fee. Welcome bonuses are left out.</li>
          <li>A benefit you used counts elsewhere only if that status or card includes it, up to its yearly limit. Upgrades clear more easily on some airlines than others.</li>
        </ul>
        <h3>Program notes</h3>
        <ul>{programs.map(p => <li key={p.id}><strong>{p.name}:</strong> {p.notes}</li>)}</ul>
        <p className="muted">Rates checked December 30, 2026. Sources disagreed on some details of {estimated.join(' and ')}, so treat those as estimates. Card terms change often; check the issuer before applying.</p>
      </section>
    </>}
  </>
}
