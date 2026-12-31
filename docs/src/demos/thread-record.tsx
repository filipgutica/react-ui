import { ThreadRecord } from '@filipgutica/react-ui'

import { loanReminders } from '../thread-record-sample.js'

export default function ThreadRecordDemo() {
  return <ThreadRecord record={loanReminders} />
}
