import type { ThreadRecordData, ThreadRecordEntry } from '@filipgutica/react-ui'

const day = '2026-10-15T'
const next = '2026-10-16T'

/** A made-up thread about an app that lends tools. */
const entries: readonly ThreadRecordEntry[] = [
  { id: 'goal-1', kind: 'goal', at: `${day}09:00:00.000Z`, title: 'Email loan reminders' },
  { id: 'email', kind: 'prompt', at: `${day}09:00:00.000Z`, title: 'Email people the day before a tool is due' },
  { id: 'step-loans', kind: 'plan-change', at: `${day}09:02:00.000Z`, title: 'Find the loans that are due', status: 'queued', refs: { messageId: 'email' } },
  { id: 'step-email', kind: 'plan-change', at: `${day}09:02:00.000Z`, title: 'Send the email', status: 'queued', refs: { messageId: 'email' } },
  { id: 'step-file', kind: 'plan-change', at: `${day}09:02:00.000Z`, title: 'Attach a calendar file', status: 'queued', refs: { messageId: 'email' } },
  {
    id: 'build-email', kind: 'agent', at: `${day}09:24:00.000Z`, title: 'Build the email', status: 'done', refs: { messageId: 'email', subagentId: 'dev' },
    agent: { role: 'Developer', model: 'Opus 5.6', startedAt: `${day}09:05:00.000Z`, endedAt: `${day}09:24:00.000Z`, tokens: 48200 },
  },
  {
    id: 'test-1', kind: 'agent', at: `${day}09:16:00.000Z`, title: 'Test the time zones', detail: 'The clock change on 25 October sent one reminder twice.', status: 'failed', refs: { messageId: 'email', parentId: 'dev', subagentId: 'tester' },
    agent: { role: 'Tester', model: 'Haiku 5.5', startedAt: `${day}09:12:00.000Z`, endedAt: `${day}09:16:00.000Z` },
  },
  {
    id: 'test-2', kind: 'agent', at: `${day}09:22:00.000Z`, title: 'Test the time zones again', detail: 'All 14 cases passed after the fix.', status: 'done', supersedes: 'test-1', refs: { messageId: 'email', parentId: 'dev', subagentId: 'tester' },
    agent: { role: 'Tester', model: 'Haiku 5.5', startedAt: `${day}09:20:00.000Z`, endedAt: `${day}09:22:00.000Z` },
  },
  { id: 'handoff', kind: 'handoff', at: `${day}09:24:00.000Z`, title: 'Pass the email to review', detail: 'With the time zone cases and a sample message.', refs: { messageId: 'email', parentId: 'dev' } },
  { id: 'loans-done', kind: 'plan-change', at: `${day}09:25:00.000Z`, title: 'Find the loans that are due', detail: 'Tomorrow, in the workshop’s own time zone', status: 'done', supersedes: 'step-loans', refs: { messageId: 'email' } },
  {
    id: 'round-1', kind: 'review-round', at: `${day}09:31:00.000Z`, title: 'Review the email', refs: { messageId: 'email' },
    review: {
      round: 1, verdict: 'changes', findings: [
        { title: 'A returned tool still gets a reminder', severity: 'blocker', outcome: 'accepted', resolution: 'Check the loan again just before sending.' },
        { title: 'Move the subject line to settings', severity: 'nit', outcome: 'rejected', resolution: 'One subject is enough for now.' },
      ],
    },
  },
  { id: 'round-2', kind: 'review-round', at: `${day}09:44:00.000Z`, title: 'Check the returned tools again', refs: { messageId: 'email' }, review: { round: 2, verdict: 'approve', findings: [] } },
  { id: 'email-sent', kind: 'result', at: `${day}09:50:00.000Z`, title: 'Reminders go out by email', detail: 'A test reminder arrived a day before the loan was due.', status: 'done', refs: { messageId: 'email', url: 'https://example.org/reminders/pull/12' } },
  { id: 'email-done', kind: 'plan-change', at: `${day}09:50:00.000Z`, title: 'Send the email', status: 'done', supersedes: 'step-email', refs: { messageId: 'email' } },

  { id: 'goal-2', kind: 'goal', at: `${day}13:05:00.000Z`, title: 'Send loan reminders', supersedes: 'goal-1' },
  { id: 'text', kind: 'prompt', at: `${day}13:05:00.000Z`, title: 'Let people choose an email or a text message', detail: 'Many people in the North workshop do not read email during the day.', supersedes: 'email' },
  { id: 'file-off', kind: 'plan-change', at: `${day}13:06:00.000Z`, title: 'Attach a calendar file', status: 'cancelled', supersedes: 'step-file', refs: { messageId: 'text' } },
  { id: 'step-choice', kind: 'plan-change', at: `${day}13:06:00.000Z`, title: 'Add the choice to the profile page', status: 'queued', refs: { messageId: 'text' } },
  { id: 'step-text', kind: 'plan-change', at: `${day}13:06:00.000Z`, title: 'Send the text message', status: 'queued', refs: { messageId: 'text' } },
  { id: 'step-note', kind: 'plan-change', at: `${day}13:06:00.000Z`, title: 'Write the release note', status: 'queued', refs: { messageId: 'text' } },
  {
    id: 'vote', kind: 'council', at: `${day}13:20:00.000Z`, title: 'What should a new member get?', refs: { messageId: 'text' },
    council: {
      votes: [
        { voter: 'Design', choice: 'Email' },
        { voter: 'Support', choice: 'Email', reason: 'Every member already has an address.' },
        { voter: 'Workshop lead', choice: 'Text message', reason: 'Most people miss the email.' },
        { voter: 'Security', choice: 'Email' },
        { voter: 'Data', choice: 'No reminder' },
      ],
      dissent: 'The workshop lead expects more late returns with email.', decision: 'Start with email, and ask on the first loan.',
    },
  },
  { id: 'choice-done', kind: 'plan-change', at: `${day}14:10:00.000Z`, title: 'Add the choice to the profile page', status: 'done', supersedes: 'step-choice', refs: { messageId: 'text' } },
  { id: 'choice-live', kind: 'result', at: `${day}14:10:00.000Z`, title: 'Members can choose how to be reminded', status: 'done', refs: { messageId: 'text', url: 'https://example.org/reminders/pull/14' } },
  { id: 'text-now', kind: 'plan-change', at: `${day}14:12:00.000Z`, title: 'Send the text message', detail: 'With the same check just before sending', status: 'running', supersedes: 'step-text', refs: { messageId: 'text' } },
  { id: 'build-text', kind: 'agent', at: `${day}14:12:00.000Z`, title: 'Build the text message', status: 'running', agent: { role: 'Developer', model: 'Opus 5.6', startedAt: `${day}14:12:00.000Z` }, refs: { messageId: 'text', subagentId: 'dev-2' } },
  { id: 'number', kind: 'agent', at: `${day}14:20:00.000Z`, title: 'Check phone numbers', status: 'running', agent: { role: 'Tester', model: 'Haiku 5.5', startedAt: `${day}14:20:00.000Z` }, refs: { messageId: 'text', parentId: 'dev-2', subagentId: 'tester-2' } },

  { id: 'two-days', kind: 'prompt', at: `${next}08:30:00.000Z`, title: 'Try a reminder two days before', refs: { forkOf: 'email' } },
  { id: 'two-days-plan', kind: 'decision', at: `${next}08:34:00.000Z`, title: 'Keep one day as the default', detail: 'Two days suits long loans only, so it waits for more requests.', refs: { messageId: 'two-days' } },
  { id: 'stray', kind: 'note', at: `${next}08:40:00.000Z`, title: 'The test mailbox is full', detail: 'Someone must empty it by Friday.' },
]

export const loanReminders: ThreadRecordData = { schema: 1, environmentId: 'demo', threadId: 'loan-reminders', revision: 14, updatedAt: `${next}08:40:00.000Z`, entries }

const builder = { role: 'Developer', model: 'Opus 5.6', startedAt: `${day}14:12:00.000Z` }

/** What arrives next in the same thread, one update at a time. */
export const loanUpdates: readonly (readonly ThreadRecordEntry[])[] = [
  [{
    id: 'number-done', kind: 'agent', at: `${next}08:50:00.000Z`, title: 'Check phone numbers', detail: 'Two test numbers were refused, as they should be.', status: 'done', supersedes: 'number', refs: { messageId: 'text', parentId: 'dev-2', subagentId: 'tester-2' },
    agent: { role: 'Tester', model: 'Haiku 5.5', startedAt: `${day}14:20:00.000Z`, endedAt: `${day}14:32:00.000Z` },
  }],
  [{ id: 'text-stuck', kind: 'agent', at: `${next}09:10:00.000Z`, title: 'Build the text message', detail: 'The message service needs an account.', status: 'blocked', supersedes: 'build-text', agent: builder, refs: { messageId: 'text', subagentId: 'dev-2' } }],
  [{ id: 'account', kind: 'prompt', at: `${next}09:30:00.000Z`, title: 'The account is ready, so carry on' }],
  [
    { id: 'text-built', kind: 'agent', at: `${next}09:50:00.000Z`, title: 'Build the text message', status: 'done', supersedes: 'text-stuck', agent: { ...builder, endedAt: `${next}09:50:00.000Z` }, refs: { messageId: 'text', subagentId: 'dev-2' } },
    { id: 'text-done', kind: 'plan-change', at: `${next}09:50:00.000Z`, title: 'Send the text message', status: 'done', supersedes: 'text-now', refs: { messageId: 'text' } },
    { id: 'text-live', kind: 'result', at: `${next}09:50:00.000Z`, title: 'Reminders go out by text message', status: 'done', refs: { messageId: 'account' } },
  ],
]

/** The same thread after `count` more updates. */
export const loanRemindersAfter = (count: number): ThreadRecordData => {
  const added = loanUpdates.slice(0, count).flat()
  return { ...loanReminders, revision: loanReminders.revision + count, updatedAt: added.at(-1)?.at ?? loanReminders.updatedAt, entries: [...loanReminders.entries, ...added] }
}
