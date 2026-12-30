import { AgentPickerAcquisition } from './agent-launch-picker-acquisition-queue'
import type { AgentPickerEntry } from '../../../../shared/agent-launch/picker/agent-launch-picker'
import type {
  AgentPickerAcquisitionObserver as Observer,
  AgentPickerAcquisitionReads as Reads
} from './agent-picker-inventory-source'

/** Pending local IPC outlives observers; matching menus must retain its physical owner. */
const pending = new Map<string, AgentPickerAcquisition>()

function releaseAgentPickerAcquisition(resource: AgentPickerAcquisition): void {
  if (pending.get(resource.key) === resource) {
    pending.delete(resource.key)
  }
}

export function observeAgentPickerAcquisition(
  key: string,
  entries: AgentPickerEntry[],
  reads: Reads,
  observer: Observer
) {
  let resource = pending.get(key)
  if (!resource) {
    resource = new AgentPickerAcquisition(key, entries, reads, releaseAgentPickerAcquisition)
    pending.set(key, resource)
  }
  return resource.observe(observer)
}

export function retryAgentPickerCatalog(key: string, agent: string, relist = false) {
  pending.get(key)?.retry(agent, relist)
}

export function prioritizeAgentPickerCatalog(key: string) {
  pending.get(key)?.prioritize()
}

export function demandAgentPickerModelEfforts(key: string, agent: string, model: string) {
  pending.get(key)?.demandModel(agent, model)
}

export function currentAgentPickerAcquisition(key: string) {
  const resource = pending.get(key)
  return resource?.currentEntries()
}

export function agentPickerAcquisitionDiagnostics() {
  return [...pending.values()].map((resource) => ({ key: resource.key, ...resource.diagnostics() }))
}
