import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/app'
import { must, useLoad } from '../lib/useLoad'
import type { Database } from '../lib/database.types'
import { pct, usd } from '../lib/format'
import { Code, Loading, Problem, SPLIT, ValueSplit, You } from '../components/ui'

type Row = Database['public']['Functions']['community_members']['Returns'][number]

export default function Member() {
  const { handle } = useParams()
  const { programs } = useApp()
  const { data, error } = useLoad(async () => must(await supabase.rpc('community_members')), [])
  if (error) return <Problem>{error}</Problem>
  if (!data) return <Loading />
  const m = data.find(x => x.handle === handle), me = data.find(x => x.is_me)
  if (!m) return <div className="empty"><h1>No member here</h1><p>They may have stopped sharing, or changed their handle.</p><Link to="/community">Back to the community</Link></div>
  const peers = data.filter(x => x.program_id === m.program_id)
  const rank = 1 + peers.filter(x => x.return_pct > m.return_pct).length
  const program = programs.find(p => p.id === m.program_id)!
  const rows: [string, (x: Row) => string][] = [
    ['Percent back', x => pct(x.return_pct)], ['Net value', x => usd(x.net_value)], ['Points earned', x => usd(x.points_value)],
    ['Benefits used', x => usd(x.benefits_value)], ['Card fees', x => usd(x.card_fees)], ['Flights and card spending', x => usd(x.total_spend)]]
  return <>
    <p><Link to="/community">Community</Link></p>
    <div className="heading"><h1>{m.display_name || m.handle} {m.is_me && <You />}</h1></div>
    <p className="lede"><Code id={m.program_id} /> {m.tier_name}{m.home_airport && `, based at ${m.home_airport}`}. Ranks {rank} of {peers.length} in {program.name} for percent back.{m.is_sample && !m.is_me && ' This is a made-up sample member.'}</p>
    <section><h2>Where the value comes from</h2><ValueSplit parts={[{ name: 'Points', value: m.points_value, color: SPLIT.flying[0], ink: SPLIT.flying[1] }, { name: 'Benefits used', value: m.benefits_value, color: SPLIT.benefits[0], ink: SPLIT.benefits[1] }]} /></section>
    <section><h2>{m.is_me || !me ? 'Last 12 months' : 'Side by side, last 12 months'}</h2><div className="scroll"><table>
      <thead><tr><td /><th className="n">{m.display_name || m.handle}</th>{!m.is_me && me && <th className="n">You</th>}</tr></thead>
      <tbody>{rows.map(([label, f]) => <tr key={label}><th scope="row">{label}</th><td className="n">{f(m)}</td>{!m.is_me && me && <td className="n">{f(me)}</td>}</tr>)}</tbody>
    </table></div></section>
  </>
}
