import { index } from '../lib/content'
export function GET() {
  return Response.json(index)
}
