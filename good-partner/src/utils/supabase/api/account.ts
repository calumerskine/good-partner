import { supabase } from '@/utils/supabase/client'

/**
 * Deletes the caller's account and everything under it, now. Signing the
 * device out afterwards (`signOut({ scope: 'local' })`) is the caller's.
 */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_account')
  if (error) throw error
}

/**
 * Whether another account already has this address. Provisional (S3b may stop
 * calling it). Ten checks a day per user and thirty per client address; past
 * either it throws GP301
 * (`DB_ERROR.emailChecksSpent`).
 */
export async function emailInUse(email: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('email_in_use', { p_email: email })
  if (error) throw error
  if (data === null || data === undefined) throw new Error('email_in_use returned nothing')
  return data
}
