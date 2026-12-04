// Additive relay for Netzwerky Google sign-in. Netzwerky's own domain cannot be
// added to the shared Google client (unverified-domain limit), so Google sends
// the browser here instead. This route exchanges the code, then hands the
// verified identity to Netzwerky over a shared-secret POST and redirects the
// browser back to Netzwerky with the session token it returns.
// It reads and writes no Menschen table and does not touch /api/auth/google/*.

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo'
const NW_ORIGIN = 'https://netzwerky.pages.dev'

interface RelayEnv {
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  NW_RELAY_SECRET?: string
}

const back = (params: Record<string, string>) =>
  Response.redirect(`${NW_ORIGIN}/#auth-callback?${new URLSearchParams(params).toString()}`, 302)

export async function nwCallback(request: Request, env: RelayEnv): Promise<Response> {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.NW_RELAY_SECRET) return back({ error: 'google_not_configured' })
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  if (url.searchParams.get('error')) return back({ error: 'google_denied' })
  if (!code || !state) return back({ error: 'invalid_state' })

  const tokenRes = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: `${url.origin}/api/auth/google/nw-callback`,
    }).toString(),
  })
  if (!tokenRes.ok) return back({ error: 'google_exchange_failed' })
  const tokens = (await tokenRes.json()) as { access_token?: string }
  if (!tokens.access_token) return back({ error: 'google_exchange_failed' })

  const infoRes = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${tokens.access_token}` } })
  if (!infoRes.ok) return back({ error: 'google_userinfo_failed' })
  const info = (await infoRes.json()) as { sub?: string; email?: string; email_verified?: boolean; name?: string; picture?: string }
  if (!info.sub || !info.email || info.email_verified === false) return back({ error: 'google_email_unverified' })

  const relay = await fetch(`${NW_ORIGIN}/api/auth/google/relay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Relay-Secret': env.NW_RELAY_SECRET },
    body: JSON.stringify({ state, sub: info.sub, email: info.email, name: info.name ?? null, picture: info.picture ?? null }),
  })
  if (!relay.ok) return back({ error: 'google_relay_failed' })
  const out = (await relay.json()) as { token?: string }
  if (!out.token) return back({ error: 'google_relay_failed' })
  return back({ token: out.token, provider: 'google' })
}
