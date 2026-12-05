import { supabase } from '@/utils/supabase/client'

/**
 * Deletes the caller's account and everything under it, now. Signing the
 * device out afterwards (`signOut({ scope: 'local' })`) is the caller's.
 */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_account')
  if (error) throw error
}

