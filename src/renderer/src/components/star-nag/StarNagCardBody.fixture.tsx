import { defineFixture } from '../../component-fixtures/component-fixture'
import { StarNagCardBody } from './StarNagCardBody'

const noop = (): void => {}
const noopAsync = async (): Promise<void> => {}

export const starPrompt = defineFixture({
  width: 392,
  render: () => (
    <div className="notification-card-stack p-4">
      <StarNagCardBody
        mode="gh"
        busy={false}
        onSetMode={noop}
        onSetBusy={noop}
        onSetVisible={noop}
        openRepoUrl={noopAsync}
      />
    </div>
  )
})
