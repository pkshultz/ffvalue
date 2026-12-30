export const usd = (n: number, cents = false) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }).replace('-', '−')
export const num = (n: number) => Math.round(n).toLocaleString('en-US')
export const pct = (n: number) => `${n.toFixed(1).replace('-', '−')}%`
export const cpp = (n: number) => `${Number(n.toFixed(2))}¢`
// Dates are plain YYYY-MM-DD, so build them locally to avoid slipping a day.
export const day = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const FARES = { basic: 'Basic', main: 'Main cabin', extra: 'Extra legroom / premium economy', first: 'First / business' } as const
export const CATEGORIES = { airline: 'Airline extras (bags, seats, food)', dining: 'Dining', grocery: 'Groceries', gas: 'Gas', travel: 'Hotels and other travel', other: 'Everything else' } as const
