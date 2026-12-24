import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/orca-profiles/constants'
import SidebarNav from './SidebarNav'

const allNavButtons = {
  ...getDefaultSettings('/home/me'),
  showTasksButton: true,
  showAutomationsButton: true,
  showArtifactsButton: true,
  showSkillsButton: true,
  showPluginsButton: true,
  showMobileButton: true
}

export const navRows = defineFixture({
  width: 288,
  store: { settings: allNavButtons },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav />
    </div>
  )
})

export const navRowsActive = defineFixture({
  width: 288,
  store: { settings: allNavButtons, activeView: 'automations' },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav />
    </div>
  )
})

const allNavButtonsOff = {
  ...getDefaultSettings('/home/me'),
  showTasksButton: false,
  showAutomationsButton: false,
  showArtifactsButton: false,
  showSkillsButton: false,
  showPluginsButton: false,
  showMobileButton: false
}

export const navRowsMinimal = defineFixture({
  width: 288,
  store: { settings: allNavButtonsOff },
  render: () => (
    <div className="w-[288px] bg-worktree-sidebar pb-4">
      <SidebarNav />
    </div>
  )
})
