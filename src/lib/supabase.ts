import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key) throw new Error('Copy .env.example to .env.local and fill in your Supabase URL and publishable key.')

export const isLocal = ['127.0.0.1', 'localhost'].includes(new URL(url).hostname)

export const supabase = createClient<Database>(url, key)
