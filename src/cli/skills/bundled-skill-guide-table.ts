import { RuntimeClientError } from '../runtime/connection/types'

export type BundledSkillGuideReference = {
  name: string
  markdown: string
}

export type BundledSkillGuide = {
  name: string
  description: string
  markdown: string
  aliases: readonly string[]
  references: readonly BundledSkillGuideReference[]
}

export function publicSkillName(name: string): string {
  return name === 'orca-plugin-authoring'
    ? 'manta-extension-authoring'
    : name.replace(/^orca-/, 'manta-')
}

// Only translate known bundled topics. Keep paths to previously installed skill folders intact.
export function publicGuideText(text: string, guides: readonly BundledSkillGuide[]): string {
  return text.replace(/(?<![\w./-])orca-[a-z-]+(?![\w/-])/g, (name) =>
    guides.some((guide) => guide.name === name) ? publicSkillName(name) : name
  )
}

function canonicalGuides(guides: readonly BundledSkillGuide[]): BundledSkillGuide[] {
  return [...guides].sort((left, right) =>
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0
  )
}

/** Defer the large guide table so unrelated commands avoid its startup cost. */
export async function loadCanonicalGuides(): Promise<BundledSkillGuide[]> {
  const { BUNDLED_SKILL_GUIDES } = await import('./bundled-skill-guides.js')
  return canonicalGuides(BUNDLED_SKILL_GUIDES).map((guide) => {
    const displayName = publicSkillName(guide.name)
    return displayName === guide.name
      ? guide
      : { ...guide, aliases: [...guide.aliases, displayName] }
  })
}

export function requireTopic(
  flags: Map<string, string | boolean>,
  guides: BundledSkillGuide[]
): BundledSkillGuide {
  const availableTopics = guides.map((guide) => publicSkillName(guide.name)).join(', ')
  const topic = flags.get('topic')
  if (typeof topic !== 'string' || topic.length === 0) {
    throw new RuntimeClientError(
      'invalid_argument',
      `Missing skill topic. Available topics: ${availableTopics}`
    )
  }
  // Installed stubs can retain old topics indefinitely, so aliases must remain valid lookup keys.
  const guideByTopic = new Map<string, BundledSkillGuide>(
    guides.flatMap((guide) => [guide.name, ...guide.aliases].map((name) => [name, guide]))
  )
  const guide = guideByTopic.get(topic)
  if (!guide) {
    throw new RuntimeClientError(
      'invalid_argument',
      `Unknown skill topic "${topic}". Available topics: ${availableTopics}`
    )
  }
  return guide
}
