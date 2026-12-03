export async function publicServices(request, db) {
  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { Allow: 'GET' } })
  }

  const { results } = await db.prepare(
    "SELECT id, title FROM services WHERE _status = 'published' ORDER BY created_at DESC, id DESC LIMIT 100",
  ).all()
  return Response.json({ docs: results })
}
