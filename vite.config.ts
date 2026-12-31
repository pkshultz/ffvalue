import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  // Everything prefixed VITE_ ends up in the browser, so a secret key must never be here.
  if (env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_secret_')) throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable key.')
  // WORKERS_CI is set by Cloudflare. Fail the deploy rather than publish a blank page.
  if (process.env.WORKERS_CI && !(env.VITE_SUPABASE_URL?.startsWith('https://') && env.VITE_SUPABASE_PUBLISHABLE_KEY))
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY as build variables in Cloudflare.')
  return { plugins: [react()] }
})
