import { defineFixture } from '../../component-fixtures/component-fixture'
import { Button } from './button'
import { Card, CardContent } from './card'
import { Input } from './input'
import { Label } from './label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'
import { Switch } from './switch'
import { Textarea } from './textarea'

export const narrow = defineFixture({
  width: 360,
  render: () => (
    <Card>
      <CardContent>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="project-name">Project name</Label>
            <Input id="project-name" defaultValue="Manta" />
          </div>
          <Select defaultValue="local">
            <SelectTrigger className="w-full" aria-label="Host">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="local">Local workspace</SelectItem>
            </SelectContent>
          </Select>
          <Textarea aria-label="Description" placeholder="Add a description" />
          <Label className="justify-between">
            Show in sidebar
            <Switch defaultChecked />
          </Label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost">Cancel</Button>
            <Button>Save changes</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
})
