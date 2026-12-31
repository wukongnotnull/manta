import { readFileSync } from 'node:fs'
export const getStaticPaths = () =>
  ['manta-extension.v2.schema', 'manta-catalog.v2.schema'].map((name) => ({ params: { name } }))
export const GET = ({ params }: { params: { name: string } }) =>
  new Response(readFileSync(`../schemas/extensions/${params.name}.json`), {
    headers: { 'Content-Type': 'application/json' }
  })
