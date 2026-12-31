import { defineCheck } from 'orca/testing'

const capabilities = ['workspace:read', 'agent:read']

export default defineCheck({
  start: { capabilities, results: { 'workspace.readContext': null } },
  active: {
    capabilities,
    results: {
      'workspace.readContext': {
        displayName: 'Demo',
        branch: 'main',
        terminals: [{ id: 'demo-terminal' }]
      },
      'agents.list': {
        agents: [
          {
            terminalId: 'demo-terminal',
            agent: 'codex',
            title: null,
            state: 'working',
            stateStartedAt: 0
          }
        ]
      }
    }
  }
})
