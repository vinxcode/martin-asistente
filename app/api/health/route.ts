export async function GET() { return Response.json({ status: 'ok', voice: process.env.NODE_ENV === 'development' ? 'mock' : 'unavailable' }) }
