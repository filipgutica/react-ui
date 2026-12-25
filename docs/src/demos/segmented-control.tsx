import { SegmentedControl } from '@filipgutica/react-ui'
import { useState } from 'react'

const views = [
  { value: 'list', label: 'List' },
  { value: 'board', label: 'Board' },
  { value: 'timeline', label: 'Timeline' },
] as const

export default function SegmentedControlDemo() {
  const [view, setView] = useState<typeof views[number]['value']>('list')
  return <SegmentedControl label="View" items={views} value={view} onValueChange={setView} />
}
