import { examples, type Example } from '../../../examples/data'
import { archive } from '../../../examples/archive'

export function getStaticPaths() {
  return examples.map((example) => ({ params: { slug: example.slug }, props: { example } }))
}

export function GET({ props }: { props: { example: Example } }) {
  return new Response(new Uint8Array(archive(props.example).zip), {
    headers: { 'Content-Type': 'application/zip' }
  })
}
