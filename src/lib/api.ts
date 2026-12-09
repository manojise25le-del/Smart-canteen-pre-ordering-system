// A small helper so every API answers errors in the same shape:
// { "error": "message" } with a suitable status code.
export function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}