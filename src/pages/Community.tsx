import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/app'
import { must, useLoad } from '../lib/useLoad'
import { pct, usd } from '../lib/format'
import { Code, Loading, Problem, Segmented, You } from '../components/ui'

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const LEVELS = ['No status', 'Entry status', 'Mid status', 'High status', 'Top status']

export default function Community() {
  const { me, programs } = useApp()
  const [program, setProgram] = useState('')
  const [level, setLevel] = useState('')
  const [sort, setSort] = useState<'return_pct' | 'net_value'>('return_pct')
  const { data, error } = useLoad(async () => {
    const [members, benefits] = await Promise.all([supabase.rpc('community_members'), supabase.rpc('community_benefits')])
    return { members: must(members), benefits: must(benefits) }
  }, [])
  if (error) return <Problem>{error}</Problem>
  if (!data) return <Loading />

  const shown = data.members.filter(m => (!program || m.program_id === program) && (!level || m.level === Number(level))).sort((a, b) => b[sort] - a[sort])
  const mine = data.members.find(m => m.is_me)
  const inView = shown.some(m => m.is_me)
  const others = shown.filter(m => !m.is_me)
  const beaten = mine ? others.filter(m => m[sort] < mine[sort]).length : 0
  const samples = data.members.filter(m => m.is_sample && !m.is_me).length
  const xs = data.members.map(m => m.return_pct)
  const lo = Math.min(0, Math.floor(Math.min(...xs, 0) / 5) * 5), hi = Math.max(5, Math.ceil(Math.max(...xs, 5) / 5) * 5)
  const at = (v: number) => 100 * (v - lo) / (hi - lo)
  const ticks = Array.from({ length: (hi - lo) / 5 + 1 }, (_, i) => lo + i * 5)
  const title = sort === 'return_pct' ? 'return on spending' : 'net value'

  return <>
    <div className="heading"><h1>Who’s getting the most value</h1></div>
    {samples > 0 && <p className="notice">{samples} of the members here are made-up samples, so you can see how this page works before real people join.</p>}
    <div className="filters">
      <label>Program <select value={program} onChange={e => setProgram(e.target.value)}><option value="">All programs</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Status <select value={level} onChange={e => setLevel(e.target.value)}><option value="">Any status</option>{LEVELS.map((l, i) => <option key={l} value={i}>{l}</option>)}</select></label>
      <Segmented label="Rank by" value={sort} onChange={setSort} options={[['return_pct', '% back'], ['net_value', 'Net dollars']]} />
    </div>
    {mine ? <p className="lede">{others.length === 0 ? 'No other members match these filters.' : <>You’re ahead of <strong>{beaten} of {others.length}</strong> {others.length === 1 ? 'member' : 'members'} on {title}: {sort === 'return_pct' ? `${pct(mine.return_pct)} back, against a median of ${pct(median(others.map(m => m.return_pct)))}` : `${usd(mine.net_value)}, against a median of ${usd(median(others.map(m => m.net_value)))}`}.{!inView && ' (You’re outside these filters.)'}</>}</p>
      : <p className="lede">Log at least $500 of flights or card spending to see where you stand.</p>}

    <section><h2>Percent back, by program</h2>
      <p className="muted">Each dot is a member. The upright line is that program’s median.</p>
      <figure className="strip">
        {programs.filter(p => !program || p.id === program).map(p => {
          const row = shown.filter(m => m.program_id === p.id)
          return <div className="strip-row" key={p.id}>
            <span className="strip-name"><Code id={p.id} /> <span>{p.name}</span></span>
            <div className="strip-track">
              {ticks.map(t => <i key={t} className={t === 0 ? 'grid zero' : 'grid'} style={{ left: `${at(t)}%` }} />)}
              {row.length > 1 && <i className="median" style={{ left: `${at(median(row.map(m => m.return_pct)))}%` }} />}
              {[...row].sort((a, b) => Number(a.is_me) - Number(b.is_me)).map(m => <Link key={m.handle} to={`/community/${m.handle}`} className={m.is_me ? 'dot me tip' : 'dot tip'} style={{ left: `${at(m.return_pct)}%` }} data-tip={`${m.is_me ? 'You' : m.display_name || m.handle}: ${pct(m.return_pct)} back, ${m.tier_name}`} aria-label={`${m.is_me ? 'You' : m.display_name || m.handle}, ${p.name}, ${pct(m.return_pct)} back`} />)}
            </div>
          </div>
        })}
        <div className="strip-row axis"><span /><div className="strip-track">{ticks.map(t => <span key={t} style={{ left: `${at(t)}%` }}>{pct(t).replace('.0', '')}</span>)}</div></div>
      </figure>
    </section>

    <section><h2>Members</h2>{shown.length === 0 ? <p className="muted">No members match these filters.</p> : <div className="scroll"><table>
      <thead><tr><th className="n">#</th><th>Member</th><th>Program<span className="wide"> and status</span></th><th className="n wide">Spent</th><th className="n">Net value</th><th className="n">% back</th></tr></thead>
      <tbody>{shown.map((m, i) => <tr key={m.handle} className={m.is_me ? 'mine' : ''}><td className="n muted">{i + 1}</td><th scope="row"><Link to={`/community/${m.handle}`}>{m.display_name || m.handle}</Link> {m.is_me && <You />}</th><td><Code id={m.program_id} /> <span className="wide">{m.tier_name}</span></td><td className="n wide">{usd(m.total_spend)}</td><td className="n">{usd(m.net_value)}</td><td className="n">{pct(m.return_pct)}</td></tr>)}</tbody>
    </table></div>}</section>

    <section><h2>Benefits other members use</h2><div className="scroll"><table>
      <thead><tr><th>Benefit</th><th className="n">Members using it</th><th className="n">Average value to them</th><th className="n">Value to you</th></tr></thead>
      <tbody>{data.benefits.map(b => <tr key={b.benefit_id}><th scope="row">{b.name}</th><td className="n">{b.member_share == null ? 'No data' : `${b.member_share}%`}</td><td className="n">{b.avg_value == null ? 'No data' : usd(b.avg_value)}</td><td className="n">{b.my_value ? usd(b.my_value) : <span className="muted">Not used</span>}</td></tr>)}</tbody>
    </table></div></section>
    <p className="muted">Everyone is measured over the last 12 months with the same standard point and benefit values, so your number here can differ from your own dashboard. All activity is self-reported. {me.profile.is_public ? 'You’re sharing your totals.' : 'Only you can see your entry.'} <Link to="/profile">Change sharing</Link></p>
  </>
}
