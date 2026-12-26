import { SegmentedControl, Switch, Tabs, TabsContent, TabsList, TabsTrigger, ToggleButton } from '@filipgutica/react-ui'
import { SiteAppearancePicker } from '@filipgutica/react-ui/site'
import type { SiteAppearanceChoice } from '@filipgutica/react-ui/site'
import { useEffect, useState } from 'react'

// Widths that differ, so a wrong edge or a wrong direction shows.
const names = ['Up', 'Overview', 'All', 'Notification settings', 'Log']

/** As an app does with a choice that it reads from storage after mount. */
const useRestored = (value: string | undefined, set: (value: string) => void) => {
  useEffect(() => { if (value) set(value) }, [value, set])
}

function Strip({ label, start = 'Up', restored, dir, count = names.length }: { label: string, start?: string, restored?: string, dir?: 'rtl', count?: number }) {
  const [value, setValue] = useState(start)
  useRestored(restored, setValue)
  const shown = names.slice(0, count)
  return (
    <Tabs value={value} onValueChange={setValue} dir={dir}>
      <TabsList label={label}>{shown.map(name => <TabsTrigger key={name} value={name}>{name}</TabsTrigger>)}</TabsList>
      {shown.map(name => <TabsContent key={name} value={name}>{`${name} panel`}</TabsContent>)}
    </Tabs>
  )
}

const items = names.map(name => ({ value: name, label: name }))

export function Motion() {
  const [restored, setRestored] = useState('Up')
  const [count, setCount] = useState(2)
  const [appearance, setAppearance] = useState<SiteAppearanceChoice>('system')
  useRestored('Log', setRestored)
  return (
    <>
      <Strip label="Tabs" />
      <SegmentedControl label="Segments" items={items} defaultValue="Up" />
      <Strip label="Restored tabs" restored="Log" />
      <SegmentedControl label="Restored segments" items={items} value={restored} onValueChange={setRestored} />
      <SiteAppearancePicker value={appearance} onValueChange={setAppearance} />
      <Switch label="Motion switch" />
      <ToggleButton>Motion toggle</ToggleButton>
      <div className="narrow"><Strip label="Narrow tabs" /></div>
      <div className="narrow" dir="rtl"><Strip label="Right-to-left tabs" dir="rtl" /></div>
      <div className="narrow"><Strip label="Growing tabs" count={count} /></div>
      <button type="button" onClick={() => setCount(names.length)}>Add tabs</button>
    </>
  )
}
