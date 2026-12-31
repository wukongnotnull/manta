// @protected-copy
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { Badge } from '../../ui/badge'
import type { ExtensionSkillListing } from '../../../../../shared/plugins/contributions/extension-skill-contribution'

function changeLabel(change: NonNullable<ExtensionSkillListing['change']>, t: Translate) {
  switch (change) {
    case 'added':
      return t('extensionSkills.added', 'Added')
    case 'modified':
      return t('extensionSkills.modified', 'Modified')
    case 'unchanged':
      return t('extensionSkills.unchanged', 'Unchanged')
    case 'unknown':
      return t('extensionSkills.unknown', 'Comparison unavailable')
  }
}

export function ExtensionSkillConsent({ skills }: { skills?: readonly ExtensionSkillListing[] }) {
  const t = useTranslate()
  return skills?.length ? (
    <ul className="space-y-1 px-3.5 pb-3 pl-[2.375rem] text-xs leading-5 [overflow-wrap:anywhere] @max-md/consent:pl-3.5">
      {skills.map((skill) => (
        <li key={skill.name}>
          {skill.change ? (
            <Badge
              className="mr-1.5 align-middle"
              variant={skill.change === 'unchanged' ? 'compactMuted' : 'warning'}
            >
              {changeLabel(skill.change, t)}
            </Badge>
          ) : null}
          <span className="font-medium">{skill.name}</span>
          <span className="text-muted-foreground"> · {skill.description || skill.path}</span>
        </li>
      ))}
    </ul>
  ) : null
}
