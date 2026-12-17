import { defineFixture } from '../../../component-fixtures/component-fixture'
import SidebarNav from '../../sidebar/chrome/SidebarNav'
import Landing from './Landing'

const emptyWorkspace = {
  store: {
    repos: [],
    setupGuideSidebarDismissed: true,
    refreshPreflightStatus: async () => {}
  },
  setup: () => {
    window.api.gh.checkOrcaStarred = async () => null
  }
}

export const desktop = defineFixture({
  ...emptyWorkspace,
  width: 960,
  interact: async (frame) => {
    // Wait for the lazy Tasks row before comparing the two themes.
    const deadline = performance.now() + 5000
    while (!frame.querySelector('[data-contextual-tour-target="sidebar-tasks"]')) {
      if (performance.now() > deadline) {
        throw new Error('Sidebar navigation did not load')
      }
      await new Promise(requestAnimationFrame)
    }
  },
  render: () => (
    <div className="app-shell-frame flex h-[600px]" data-shell-card="">
      <div className="w-60 bg-worktree-sidebar p-2">
        <SidebarNav />
      </div>
      <div data-workspace-shell-content="" className="min-w-0 flex-1 overflow-hidden">
        <Landing />
      </div>
    </div>
  )
})

export const narrow = defineFixture({
  ...emptyWorkspace,
  width: 360,
  render: () => (
    <div className="relative h-[460px]">
      <Landing />
    </div>
  )
})
