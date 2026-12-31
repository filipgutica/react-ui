import { Button, SegmentedControl, ThreadRecord } from '@filipgutica/react-ui'
import type { ThreadRecordFreshness } from '@filipgutica/react-ui'
import { useState } from 'react'

import { loanRemindersAfter, loanUpdates } from '../thread-record-sample.js'

/** The host knows how fresh the record is, and passes a whole new record for each update. */
export default function ThreadUpdatesExample() {
  const [count, setCount] = useState(0)
  const [freshness, setFreshness] = useState<ThreadRecordFreshness>('streamed')
  return (
    <>
      <div className="row">
        <Button size="sm" variant="secondary" disabled={count === loanUpdates.length} onClick={() => setCount(count + 1)}>Receive an update</Button>
        <SegmentedControl
          label="Freshness"
          value={freshness}
          onValueChange={setFreshness}
          items={[{ value: 'streamed', label: 'Live' }, { value: 'saved', label: 'Saved' }, { value: 'stale', label: 'Stale' }, { value: 'partial', label: 'Partial' }]}
        />
      </div>
      <ThreadRecord label="Live thread record" headingLevel={3} record={loanRemindersAfter(count)} freshness={freshness} />
    </>
  )
}
