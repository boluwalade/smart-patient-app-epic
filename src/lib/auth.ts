import axios from 'axios'
import pkceChallenge from 'pkce-challenge'
import { AUTH_URL, BASE_URL, CLIENT_ID, SCOPE, TOKEN_URL } from './config'

export interface Session {
  accessToken: string
  patient: string
  expiresAt: number
}

// sessionStorage, so that a sign-in ends when the tab is closed
const LOGIN_KEY = 'epic_login'
const SESSION_KEY = 'epic_session'

// Must match one of the redirect URIs registered with Epic exactly, with no trailing slash
const redirectUri = () => window.location.origin

const read = <T>(key: string): T | null => {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

export const buildAuthorizeUrl = (challenge: string, state: string, redirect: string) => {
  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: redirect,
    scope: SCOPE,
    state,
    aud: BASE_URL,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString()
  return url.href
}

export const startLogin = async () => {
  const { code_challenge, code_verifier } = await pkceChallenge()
  const state = crypto.randomUUID()
  sessionStorage.setItem(LOGIN_KEY, JSON.stringify({ state, verifier: code_verifier }))
  window.location.assign(buildAuthorizeUrl(code_challenge, state, redirectUri()))
}

// Finishes a login if Epic just sent the user back. Returns null if this is an ordinary visit.
export const finishLogin = async (): Promise<Session | null> => {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  const error = params.get('error')
  if (!code && !error) return null

  // Both can be used only once, so clear them before anything can go wrong
  const login = read<{ state: string; verifier: string }>(LOGIN_KEY)
  sessionStorage.removeItem(LOGIN_KEY)
  window.history.replaceState({}, '', window.location.pathname)

  // The state proves that this reply belongs to a login started in this tab
  if (!login || params.get('state') !== login.state) {
    throw new Error('This login could not be verified. Please log in again.')
  }
  if (!code) {
    throw new Error(error === 'access_denied'
      ? 'Access was not granted, so there is nothing to show.'
      : `Epic could not log you in (${params.get('error_description') || error}).`)
  }

  let token
  try {
    const response = await axios.post(TOKEN_URL, new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      client_id: CLIENT_ID,
      code_verifier: login.verifier,
    }))
    token = response.data
  } catch {
    throw new Error('Epic did not accept the login. Please log in again.')
  }
  if (!token.access_token || !token.patient) {
    throw new Error('Epic did not say which patient to show. Please log in again.')
  }

  const session: Session = {
    accessToken: token.access_token,
    patient: token.patient,
    expiresAt: Date.now() + (token.expires_in ?? 0) * 1000,
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export const loadSession = (): Session | null => {
  const session = read<Session>(SESSION_KEY)
  if (session?.accessToken && session.patient && Date.now() < session.expiresAt) return session
  sessionStorage.removeItem(SESSION_KEY)
  return null
}

export const clearSession = () => sessionStorage.removeItem(SESSION_KEY)
