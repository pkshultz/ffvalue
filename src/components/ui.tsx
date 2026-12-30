import { useId, type ReactNode } from 'react'
import { usd } from '../lib/format'

export const Code = ({ id }: { id: string }) => <span className="code">{id}</span>
export const You = () => <span className="you">You</span>
export const Problem = ({ children }: { children: ReactNode }) => <p className="problem" role="alert">{children}</p>
export const Loading = () => <p className="muted" role="status">Loading…</p>

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>{children(id)}{hint && <p className="hint">{hint}</p>}</div>
}

export type Period = 'past' | 'future'
export const PeriodPicker = ({ value, onChange }: { value: Period; onChange: (p: Period) => void }) =>
  <Segmented label="Period" value={value} onChange={onChange} options={[['past', 'Last 12 months'], ['future', 'Next 12 months']]} />

// One whole split into parts: where the value came from, before fees.
export function ValueSplit({ parts }: { parts: { name: string; value: number; color: string; ink: string }[] }) {
  const shown = parts.filter(p => p.value > 0)
  const total = shown.reduce((s, p) => s + p.value, 0)
  if (!total) return null
  return (
    <figure className="split">
      <div className="split-bar" role="img" aria-label={shown.map(p => `${p.name} ${usd(p.value)}, ${Math.round(100 * p.value / total)}%`).join('; ')}>
        {shown.map(p => {
          const share = p.value / total
          return <div key={p.name} style={{ flexGrow: p.value, background: p.color, color: p.ink }} data-tip={`${p.name}: ${usd(p.value)} (${Math.round(100 * share)}%)`} className="tip">{share > 0.12 && `${Math.round(100 * share)}%`}</div>
        })}
      </div>
      <figcaption>{shown.map(p => <span key={p.name}><i style={{ background: p.color }} />{p.name}</span>)}</figcaption>
    </figure>
  )
}
// oxlint-disable-next-line react/only-export-components
export const SPLIT = { flying: ['#257de0', '#fff'], card: ['#f47230', '#14171a'], benefits: ['#00b894', '#14171a'] } as const
