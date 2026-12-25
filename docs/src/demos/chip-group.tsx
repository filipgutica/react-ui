import { ChipGroup } from '@filipgutica/react-ui'
import { useState } from 'react'

const presets = [
  { value: 'none', label: 'No date' },
  { value: 'today', label: 'Today', detail: '5:00 PM' },
  { value: 'tomorrow', label: 'Tomorrow', detail: '9:00 AM' },
] as const

export default function ChipGroupDemo() {
  const [due, setDue] = useState<typeof presets[number]['value']>('none')
  return <ChipGroup label="Due" items={presets} value={due} onValueChange={setDue} />
}
