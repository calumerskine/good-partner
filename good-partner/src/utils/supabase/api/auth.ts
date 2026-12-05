import * as AppleAuthentication from 'expo-apple-authentication'
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin'
import { supabase } from '@/utils/supabase/client'

// The social helpers resolve to `null` when the user backs out, so a cancel is
// never rendered as a failure. A result without a `session` means the account
// exists but can't be used until the email is confirmed.

export async function signInWithApple() {
  let credential: AppleAuthentication.AppleAuthenticationCredential
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    })
  } catch (e) {
    if (isErrorWithCode(e) && e.code === 'ERR_REQUEST_CANCELED') return null
    throw e
  }
  if (!credential.identityToken) throw new Error('Apple sign-in failed: no identity token')
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
  })
  if (error) throw error
  return data
}

export async function signInWithGoogle() {
  await GoogleSignin.hasPlayServices()
  let response
  try {
    response = await GoogleSignin.signIn()
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) return null
    throw e
  }
  // v13+ resolves `{ type: 'cancelled' }` instead of throwing on a back-tap.
  if (!isSuccessResponse(response)) return null
  const idToken = response.data.idToken
  if (!idToken) throw new Error('Google sign-in failed: no ID token')
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'google',
    token: idToken,
  })
  if (error) throw error
  return data
}

/**
 * Ends the session. Supabase drops the stored session even when the revoke
 * call fails (offline), so this never leaves the device half signed in. The
 * Google sign-out only clears the SDK's cached account, so the next Google
 * sign-in offers the account picker rather than silently reusing this one.
 */
export async function signOut() {
  await supabase.auth.signOut()
  await GoogleSignin.signOut().catch(() => {})
}

// ── Stubbed by F4 for S3b (Rulings §4.1 A4). Each rejects until S3b builds it. ──

export type AuthOutcome = { kind: 'linked' | 'signedInExisting' | 'needsCode' | 'cancelled' }

const notBuilt = (): Promise<never> => Promise.reject(new Error('not built'))

/** The anonymous session onboarding runs under; resolves the user id. */
export function ensureGuestSession(): Promise<string> {
  return notBuilt()
}
export function linkApple(): Promise<AuthOutcome> {
  return notBuilt()
}
export function linkGoogle(): Promise<AuthOutcome> {
  return notBuilt()
}
export function claimEmail(email: string): Promise<AuthOutcome> {
  void email
  return notBuilt()
}
export function sendSignInEmail(email: string): Promise<void> {
  void email
  return notBuilt()
}
export function verifyEmailCode(email: string, code: string): Promise<AuthOutcome> {
  void email
  void code
  return notBuilt()
}
/** The Me tab's "Send the link again". */
export function resendConfirmation(): Promise<void> {
  return notBuilt()
}
