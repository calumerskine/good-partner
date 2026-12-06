import { supabase } from '@/utils/supabase/client'
import { toProfilePatch, toProfileRow, type ProfileRow } from './rows'

export type { ProfileRow } from './rows'

export const profileQueryKey = (userId: string): readonly unknown[] => ['db', 'profile', userId] as const

/** A failed read throws: it must never look like a profile with nothing in it. Null only when no row exists. */
export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data ? toProfileRow(data) : null
}

/** Writes the fields given and returns the whole row. No row is PGRST116 (thrown). */
export async function updateProfile(
  userId: string,
  patch: Partial<Omit<ProfileRow, 'id' | 'createdAt'>>,
): Promise<ProfileRow> {
  const update = toProfilePatch(patch)
  if (Object.keys(update).length === 0) {
    const current = await fetchProfile(userId)
    if (!current) throw new Error('profile not found')
    return current
  }
  const { data, error } = await supabase.from('profiles').update(update).eq('id', userId).select().single()
  if (error) throw error
  return toProfileRow(data)
}
