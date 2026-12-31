import { readFileSync } from 'node:fs'
export const GET = () =>
  new Response(readFileSync('../extensions/text-count.png'), {
    headers: { 'Content-Type': 'image/png' }
  })
