// IndexNow key file. The key proves ownership of the host to IndexNow endpoints.
export function GET() {
  return new Response('a5358767c05d491abdcd100c693bfaf7', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
