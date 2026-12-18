import { supabaseAdmin } from './adminClient'
import { getAppEnv } from '@/lib/appEnv'

// Preview and local have no database of their own. If they are ever pointed at
// the production one, this prefix keeps a live mode test from reaching real fans.
const DEV_PREFIX = 'dev:'

// Plain data, useful in a preview that has none of its own.
const SHARED_WITH_DEV = new Set(['ceuta_form', 'mercado_active'])

const scopedKey = (key: string) => (getAppEnv() === 'production' ? key : `${DEV_PREFIX}${key}`)

// Without a database, preview and local behave as if nothing were set. In
// production a missing URL is a fault and must still surface as an error.
const hasNoDatabase = () => getAppEnv() !== 'production' && !process.env.NEXT_PUBLIC_SUPABASE_URL

async function readValue(key: string): Promise<string | null> {
  if (hasNoDatabase()) return null
  const { data, error } = await supabaseAdmin
    .from('app_config')
    .select('value')
    .eq('key', key)
    .maybeSingle()
  // "Not readable" must not look like "not set": the live cron would take it
  // for a match that has not started and send the kickoff push again.
  if (error) throw new Error(`Failed to read config ${key}: ${error.message}`)
  return data?.value ?? null
}

export async function getConfig(key: string): Promise<string | null> {
  const scoped = scopedKey(key)
  const value = await readValue(scoped)
  if (value === null && scoped !== key && SHARED_WITH_DEV.has(key)) return readValue(key)
  return value
}

export async function setConfig(key: string, value: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('app_config')
    .upsert(
      { key: scopedKey(key), value, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    )
  if (error) throw new Error(`Failed to save config ${key}: ${error.message}`)
}

export async function deleteConfig(key: string): Promise<void> {
  const { error } = await supabaseAdmin.from('app_config').delete().eq('key', scopedKey(key))
  if (error) throw new Error(`Failed to delete config ${key}: ${error.message}`)
}
