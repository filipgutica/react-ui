import { Button, ThreadRecord } from '@filipgutica/react-ui'
import type { ThreadRecordData, ThreadRecordEntry } from '@filipgutica/react-ui'
import { useState } from 'react'

import { loanRemindersAfter } from '../../docs/src/thread-record-sample.js'

const at = (minute: number) => new Date(Date.UTC(2026, 9, 1, 0, minute)).toISOString()

/** As many entries as a record can hold: 400 prompts, the newest of them with 2,000 steps of work. */
const longEntries: readonly ThreadRecordEntry[] = Array.from({ length: 10_000 }, (_, index) => {
  if (index < 400) return { id: `p${index}`, kind: 'prompt', at: at(index * 10), title: `Prompt ${index + 1}` }
  const prompt = index < 8000 ? index % 399 : 399
  return { id: `w${index}`, kind: 'note', at: at(4000 + index), title: `Work ${index}`, refs: { messageId: `p${prompt}` } }
})
const long: ThreadRecordData = { schema: 1, environmentId: 'demo', threadId: 'long', revision: 1, updatedAt: at(20_000), entries: longEntries }

/** A host panel narrower than its window, which can grow, and a second record at its longest. */
export function ThreadRecordPage({ longest = false }: { longest?: boolean }) {
  const [wide, setWide] = useState(false)
  const [updates, setUpdates] = useState(0)
  if (longest) return <ThreadRecord record={{ ...long, entries: updates ? [...longEntries.slice(0, -1), { id: 'between', kind: 'prompt', at: at(3805), title: 'A prompt that arrived late' }, { id: 'now', kind: 'note', at: at(20_000), title: 'A line that makes the summary taller', status: 'running', refs: { messageId: 'p399' } }, { id: 'last', kind: 'result', at: at(20_000), title: 'The last result', status: 'done', refs: { messageId: 'p399' } }] : longEntries }} graph={<Button onClick={() => setUpdates(1)}>Update</Button>} />
  return (
    <main style={{ width: wide ? 760 : 360, maxWidth: '100%' }}>
      <Button size="sm" onClick={() => setWide(!wide)}>Resize the panel</Button>
      <Button size="sm" onClick={() => setUpdates(updates + 1)}>Update</Button>
      <ThreadRecord record={loanRemindersAfter(updates)} />
    </main>
  )
}
