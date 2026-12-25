import { OverflowMenu } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function OverflowMenuDemo() {
  const [last, setLast] = useState('')
  return (
    <>
      <span>API latency</span>
      <OverflowMenu
        label="More actions for API latency"
        items={[
          { id: 'rename', label: 'Rename' },
          { id: 'export', label: 'Export', disabled: true },
          { id: 'delete', label: 'Delete…', tone: 'danger' },
        ]}
        onSelect={setLast}
      />
      <span role="status">{last && `Chose ${last}`}</span>
    </>
  )
}
