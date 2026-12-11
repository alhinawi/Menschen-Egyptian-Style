// Shared synthesis budget for the generated-audio function (/api/tts on the
// Pages site). Every real synthesis asks this object first, so the ceiling
// holds even when Cloudflare spreads a burst across many isolates - the one
// thing an in-memory counter inside the Pages Function cannot do, because each
// isolate starts with a full window of its own.
//
// One object, one window: requests are serialised per object, so read-modify-
// write here is the atomic step. The window is in storage, not memory, so an
// evicted or restarted object cannot hand out a fresh allowance.
//
// GET /spend?limit=240&window=60000 -> {allowed:true,count:n}
//                                   -> {allowed:false,retryAfter:seconds}
export class TtsBudget implements DurableObject {
  constructor(private readonly ctx: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const limit = positive(url.searchParams.get('limit'), 240)
    const windowMs = positive(url.searchParams.get('window'), 60_000)
    const now = Date.now()
    let win = (await this.ctx.storage.get<{ start: number; count: number }>('win')) ?? { start: 0, count: 0 }
    if (now - win.start >= windowMs) win = { start: now, count: 0 }
    if (win.count >= limit) {
      const retryAfter = Math.max(1, Math.ceil((win.start + windowMs - now) / 1000))
      return reply({ allowed: false, retryAfter })
    }
    win.count += 1
    await this.ctx.storage.put('win', win)
    return reply({ allowed: true, count: win.count })
  }
}

function positive(raw: string | null, fallback: number): number {
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 100_000) : fallback
}

function reply(body: { allowed: boolean; count?: number; retryAfter?: number }): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })
}
