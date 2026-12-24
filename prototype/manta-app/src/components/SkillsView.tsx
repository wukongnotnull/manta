import { useMemo, useState } from 'react'
import type { SkillItem, SkillProvider, SkillSourceKind } from '../types'
import { Dialog } from './Dialog'
import { Icon } from './Icons'
import { MenuTrigger } from './NestedMenu'

type SkillsViewProps = {
  skills: SkillItem[]
  onShowToast: (message: string) => void
}

const SOURCE_KINDS: SkillSourceKind[] = ['home', 'repo', 'bundled', 'plugin']
const PROVIDERS: SkillProvider[] = ['agent-skills', 'claude', 'codex']

const SOURCE_KIND_LABEL: Record<SkillSourceKind, string> = {
  home: '用户目录',
  repo: '工作区',
  bundled: '内置',
  plugin: '插件'
}

const PROVIDER_LABEL: Record<SkillProvider, string> = {
  'agent-skills': 'Agent Skills',
  claude: 'Claude',
  codex: 'Codex'
}

type ProviderFilter = 'all' | SkillProvider

function providerList(skill: SkillItem): string {
  if (!skill.providers.length) {
    return '未声明'
  }
  return skill.providers.map((provider) => PROVIDER_LABEL[provider]).join(' + ')
}

export function SkillsView({ skills, onShowToast }: SkillsViewProps) {
  const [query, setQuery] = useState('')
  const [sourceFilter, setSourceFilter] = useState<'all' | SkillSourceKind>('all')
  const [providerFilter, setProviderFilter] = useState<ProviderFilter>('all')
  const [detailSkill, setDetailSkill] = useState<SkillItem | null>(null)

  const sortedSkills = useMemo(
    () =>
      [...skills].sort(
        (a, b) =>
          a.name.localeCompare(b.name, 'en') ||
          a.sourceLabel.localeCompare(b.sourceLabel, 'en') ||
          a.id.localeCompare(b.id, 'en')
      ),
    [skills]
  )

  const sourceCounts = useMemo(() => {
    const counts: Record<SkillSourceKind, number> = { home: 0, repo: 0, bundled: 0, plugin: 0 }
    for (const skill of sortedSkills) {
      counts[skill.sourceKind] += 1
    }
    return counts
  }, [sortedSkills])

  const installCountByName = useMemo(() => {
    const counts = new Map<string, number>()
    for (const skill of sortedSkills) {
      const key = skill.name.toLowerCase()
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [sortedSkills])

  const sourceFiltered = useMemo(
    () =>
      sortedSkills.filter((skill) => sourceFilter === 'all' || skill.sourceKind === sourceFilter),
    [sortedSkills, sourceFilter]
  )

  const providerCounts = useMemo(() => {
    const counts: Record<SkillProvider, number> = { 'agent-skills': 0, claude: 0, codex: 0 }
    for (const skill of sourceFiltered) {
      for (const provider of new Set(skill.providers)) {
        counts[provider] += 1
      }
    }
    return counts
  }, [sourceFiltered])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sourceFiltered.filter((skill) => {
      if (providerFilter !== 'all' && !skill.providers.includes(providerFilter)) {
        return false
      }
      if (!q) {
        return true
      }
      const haystack = [
        skill.name,
        skill.description,
        skill.sourceLabel,
        SOURCE_KIND_LABEL[skill.sourceKind],
        providerList(skill)
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [sourceFiltered, providerFilter, query])

  const uniqueNameCount = useMemo(
    () => new Set(sortedSkills.map((skill) => skill.name.toLowerCase())).size,
    [sortedSkills]
  )

  const resetFilters = () => {
    setQuery('')
    setSourceFilter('all')
    setProviderFilter('all')
  }

  const copySkillName = async (skill: SkillItem) => {
    try {
      await navigator.clipboard.writeText(skill.name)
      onShowToast(`已复制技能名 “${skill.name}”`)
    } catch {
      onShowToast('复制失败，请手动选择技能名')
    }
  }

  const agentFilterLabel = providerFilter === 'all' ? '全部 Agent' : PROVIDER_LABEL[providerFilter]

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-8">
      <div className="max-w-[1080px] mx-auto">
        <h1 className="font-prose text-[26px] font-medium text-ink-primary mt-0 mb-1">技能</h1>
        <p className="text-[13px] text-ink-muted mb-5">
          本机 Manta 发现 {skills.length} 个安装项 · {uniqueNameCount}{' '}
          个唯一技能名；同名技能可按来源分别安装
        </p>

        <section
          aria-label="技能筛选"
          className="rounded-xl border border-border-token bg-surface-2 shadow-sm px-4 py-3 mb-4"
        >
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-ink-muted mb-1.5">1 · 来源范围</div>
              <div
                className="cds-segmented max-w-full overflow-x-auto"
                role="radiogroup"
                aria-label="来源范围"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={sourceFilter === 'all'}
                  className={`cds-segmented__btn inline-flex items-center ${sourceFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setSourceFilter('all')}
                >
                  全部
                  <span className="ml-1 text-[10px] text-ink-muted tabular-nums">
                    {skills.length}
                  </span>
                </button>
                {SOURCE_KINDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    role="radio"
                    aria-checked={sourceFilter === kind}
                    className={`cds-segmented__btn inline-flex items-center ${sourceFilter === kind ? 'active' : ''}`}
                    onClick={() => setSourceFilter(kind)}
                  >
                    {SOURCE_KIND_LABEL[kind]}
                    <span className="ml-1 text-[10px] text-ink-muted tabular-nums">
                      {sourceCounts[kind]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="w-[164px] shrink-0">
              <div className="text-[11px] font-medium text-ink-muted mb-1.5">2 · 使用 Agent</div>
              <MenuTrigger
                label="按 Agent 筛选技能"
                placement="bottom-start"
                header="按 Agent 筛选"
                minWidth={210}
                items={[
                  {
                    id: 'all',
                    label: '全部 Agent',
                    hint: `${sourceFiltered.length} 项`,
                    checked: providerFilter === 'all',
                    onSelect: () => setProviderFilter('all')
                  },
                  ...PROVIDERS.map((provider) => ({
                    id: provider,
                    label: PROVIDER_LABEL[provider],
                    hint: `${providerCounts[provider]} 项`,
                    checked: providerFilter === provider,
                    onSelect: () => setProviderFilter(provider)
                  }))
                ]}
                renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                  <button
                    ref={triggerRef}
                    type="button"
                    className="cds-btn cds-btn--secondary cds-btn--sm w-full justify-between"
                    aria-label={`使用 Agent：${agentFilterLabel}`}
                    onClick={toggle}
                    {...ariaProps}
                  >
                    <span className="truncate">{agentFilterLabel}</span>
                    <Icon name="caret-down" size={11} className="shrink-0 text-ink-muted" />
                  </button>
                )}
              />
            </div>

            <div className="flex-1 min-w-[220px]">
              <label
                htmlFor="skills-query"
                className="block text-[11px] font-medium text-ink-muted mb-1.5"
              >
                3 · 关键词
              </label>
              <div className="relative">
                <Icon
                  name="magnifying-glass"
                  size={14}
                  className="text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="skills-query"
                  type="search"
                  className="cds-input w-full"
                  style={{ paddingLeft: 32, height: 30 }}
                  placeholder="搜索名称、说明或来源"
                  aria-label="搜索技能"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-border-token text-[11.5px] text-ink-muted">
            <span>筛选按来源 → Agent → 关键词逐层缩小；点击条目查看完整说明。</span>
            <span role="status" aria-live="polite" className="tabular-nums">
              {visible.length === skills.length
                ? `${visible.length} 个结果`
                : `${visible.length} / ${skills.length} 个结果`}
            </span>
          </div>
        </section>

        {visible.length === 0 ? (
          <div className="rounded-xl border border-border-token bg-surface-2 shadow-sm">
            <div className="cds-empty-state py-14">
              <Icon name="book-open" size={22} className="text-ink-muted" />
              <div className="cds-empty-state__title">没有匹配的技能</div>
              <div className="cds-empty-state__hint max-w-[420px]">
                当前筛选为{sourceFilter === 'all' ? '全部来源' : SOURCE_KIND_LABEL[sourceFilter]}·
                {agentFilterLabel}
                {query.trim() ? `·“${query.trim()}”` : ''}。调整其中一层，或清除全部筛选。
              </div>
              <button
                type="button"
                className="cds-btn cds-btn--secondary cds-btn--sm mt-2"
                onClick={resetFilters}
              >
                清除筛选
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border-token bg-surface-2 shadow-sm overflow-hidden">
            {visible.map((skill) => {
              const installCount = installCountByName.get(skill.name.toLowerCase()) ?? 1
              return (
                <button
                  key={skill.id}
                  type="button"
                  className="w-full flex items-start gap-3 px-4 py-2.5 text-left border-b border-border-token last:border-b-0 bg-transparent cursor-pointer hover:bg-surface-1 transition-colors focus-visible:outline-none focus-visible:shadow-focus"
                  onClick={() => setDetailSkill(skill)}
                >
                  <span className="w-7 h-7 mt-0.5 rounded-lg bg-surface-1 border border-border-token flex items-center justify-center text-ink-secondary shrink-0">
                    <Icon name="book-open" size={14} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="font-mono text-[13px] font-medium text-ink-primary truncate">
                        {skill.name}
                      </span>
                      {installCount > 1 && (
                        <span
                          className="shrink-0 text-[10.5px] text-ink-muted tabular-nums"
                          title={`同名技能在本机有 ${installCount} 处安装`}
                        >
                          {installCount} 处安装
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[12.5px] leading-5 text-ink-secondary">
                      {skill.description || '（无描述）'}
                    </span>
                  </span>
                  <span className="hidden sm:flex w-[245px] shrink-0 flex-col items-end gap-0.5 text-right text-[11px] leading-4 text-ink-muted">
                    <span className="max-w-full truncate">
                      {SOURCE_KIND_LABEL[skill.sourceKind]} · {providerList(skill)}
                    </span>
                    <span className="max-w-full truncate font-mono text-[10.5px]">
                      {skill.sourceLabel}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <Dialog
        open={detailSkill !== null}
        onClose={() => setDetailSkill(null)}
        ariaLabelledBy="skill-detail-title"
        maxWidth={620}
      >
        {detailSkill && (
          <>
            <div className="cds-dialog-header">
              <div className="min-w-0">
                <h2 id="skill-detail-title" className="cds-dialog-title font-mono break-all">
                  {detailSkill.name}
                </h2>
                <p className="text-[12px] text-ink-muted mt-1 mb-0">
                  {SOURCE_KIND_LABEL[detailSkill.sourceKind]} · {detailSkill.sourceLabel}
                </p>
              </div>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--icon-sm shrink-0"
                aria-label="关闭"
                onClick={() => setDetailSkill(null)}
              >
                <Icon name="x" size={14} />
              </button>
            </div>
            <div className="cds-dialog-body">
              <div className="space-y-4">
                <section>
                  <h3 className="text-[12px] font-medium text-ink-muted mt-0 mb-1.5">说明</h3>
                  <p className="text-[13.5px] leading-6 text-ink-primary whitespace-pre-wrap m-0">
                    {detailSkill.description || '（此技能没有提供描述。）'}
                  </p>
                </section>
                <dl className="grid grid-cols-[92px_minmax(0,1fr)] gap-x-4 gap-y-2 border-t border-border-token pt-4 text-[12.5px] m-0">
                  <dt className="text-ink-muted">来源范围</dt>
                  <dd className="m-0 text-ink-primary">
                    {SOURCE_KIND_LABEL[detailSkill.sourceKind]}
                  </dd>
                  <dt className="text-ink-muted">来源</dt>
                  <dd className="m-0 text-ink-primary break-words">{detailSkill.sourceLabel}</dd>
                  <dt className="text-ink-muted">可用 Agent</dt>
                  <dd className="m-0 text-ink-primary">{providerList(detailSkill)}</dd>
                  <dt className="text-ink-muted">条目 ID</dt>
                  <dd className="m-0 text-ink-primary font-mono break-all">
                    {detailSkill.id.replace(/^skill-/, '')}
                  </dd>
                </dl>
              </div>
            </div>
            <div className="cds-dialog-footer">
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm mr-auto"
                onClick={() => void copySkillName(detailSkill)}
              >
                <Icon name="copy" size={13} />
                复制技能名
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--strong cds-btn--sm"
                onClick={() => setDetailSkill(null)}
              >
                完成
              </button>
            </div>
          </>
        )}
      </Dialog>
    </div>
  )
}
