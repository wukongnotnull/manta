import { useState } from 'react'
import { defineFixture } from '../../component-fixtures/component-fixture'
import { ChoiceSelect } from './choice-select'
import { SegmentedControl } from './segmented-control'
import { ToggleGroup, ToggleGroupItem } from './toggle-group'
import { Button } from './button'
import { Checkbox } from './checkbox'
import { Input } from './input'
import { RadioGroup, RadioGroupItem } from './radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'
import { Slider } from './slider'
import { Switch, SwitchIndicator } from './switch'
import { Tabs, TabsList, TabsTrigger } from './tabs'

function BusinessControls() {
  const [file, setFile] = useState('')
  const [mode, setMode] = useState('auto')
  return (
    <div className="grid min-w-0 gap-4 bg-background p-4 text-foreground">
      <SegmentedControl
        ariaLabel="Mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'auto', label: 'Auto' },
          { value: 'remote', label: 'Remote', disabled: true, tooltip: 'Not connected' },
          { value: 'local', label: 'Local workspace' }
        ]}
      />
      <ToggleGroup type="single" aria-label="Surface" defaultValue="chat" variant="segmented-card">
        <ToggleGroupItem value="chat">Chat</ToggleGroupItem>
        <ToggleGroupItem value="cli">CLI</ToggleGroupItem>
      </ToggleGroup>
      <ChoiceSelect
        label="File"
        value={file}
        onValueChange={setFile}
        allowEmpty
        options={[
          { value: 'none', label: 'none' },
          {
            value: 'src/components/a-long-path/WorkspaceSettings.tsx',
            label: 'src/components/a-long-path/WorkspaceSettings.tsx'
          }
        ]}
      />
    </div>
  )
}

export const business = defineFixture({ width: 320, render: () => <BusinessControls /> })

export const reference = defineFixture({
  width: 360,
  render: () => (
    <div className="grid gap-5 bg-background p-4 text-foreground">
      <div className="flex items-center gap-4">
        <Switch aria-label="Notifications" defaultChecked />
        <Switch aria-label="Sync" />
        <Switch aria-label="Saving" disabled pending="saving" checked />
        <SwitchIndicator checked size="compact" />
      </div>
      <div className="flex items-center gap-4">
        <Checkbox aria-label="First" defaultChecked />
        <Checkbox aria-label="Second" />
        <Checkbox aria-label="Mixed" checked="indeterminate" />
        <RadioGroup layout="inline" defaultValue="a" aria-label="Mode">
          <RadioGroupItem value="a" aria-label="Automatic" />
          <RadioGroupItem value="b" aria-label="Manual" />
        </RadioGroup>
      </div>
      <Slider defaultValue={[35]} thumbLabels={['Volume']} />
      <Tabs defaultValue="local">
        <TabsList className="w-full" aria-label="Workspace">
          <TabsTrigger value="local">Local</TabsTrigger>
          <TabsTrigger value="remote">Remote</TabsTrigger>
          <TabsTrigger value="cloud">Cloud</TabsTrigger>
        </TabsList>
      </Tabs>
      <Input aria-label="Name" placeholder="Workspace name" />
      <Select defaultValue="system">
        <SelectTrigger aria-label="Theme" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="system">System</SelectItem>
          <SelectItem value="light">Light</SelectItem>
          <SelectItem value="dark">Dark</SelectItem>
        </SelectContent>
      </Select>
      <div className="flex flex-wrap gap-2">
        <Button>Save</Button>
        <Button variant="secondary">Cancel</Button>
        <Button variant="outline">Edit</Button>
        <Button variant="ghost">More</Button>
      </div>
    </div>
  )
})
