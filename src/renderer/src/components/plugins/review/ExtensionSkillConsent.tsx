import type { ExtensionSkillListing } from '../../../../../shared/plugins/contributions/extension-skill-contribution'

export function ExtensionSkillConsent({ skills }: { skills?: readonly ExtensionSkillListing[] }) {
  return skills?.length ? (
    <ul className="space-y-1 px-3.5 pb-3 pl-[2.375rem] text-xs leading-5 [overflow-wrap:anywhere] @max-md/consent:pl-3.5">
      {skills.map((skill) => (
        <li key={skill.name}>
          <span className="font-medium">{skill.name}</span>
          <span className="text-muted-foreground"> · {skill.description || skill.path}</span>
        </li>
      ))}
    </ul>
  ) : null
}
