import { articles, raw, type Article } from '../../lib/content'
export const getStaticPaths = () =>
  articles.map((doc) => ({ params: { slug: doc.slug }, props: { doc } }))
export function GET({ props }: { props: { doc: Article } }) {
  return new Response(raw(props.doc))
}
