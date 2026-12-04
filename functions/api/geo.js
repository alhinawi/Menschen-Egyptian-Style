// GET /api/geo -> {"country":"EG"}: the visitor's country from Cloudflare, used
// only to pick the default language for visitors who never chose one.
export function onRequestGet({ request }) {
  const country = (request.cf && request.cf.country) || request.headers.get('CF-IPCountry') || '';
  return new Response(JSON.stringify({ country }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
