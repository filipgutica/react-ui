// @vitest-environment happy-dom
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import { ThreadRecord } from '../src/index.js'
import type { ThreadRecordData, ThreadRecordEntry } from '../src/index.js'
import { skillExample } from './fixtures/thread-record.js'

afterEach(cleanup)

const at = (minute: number) => new Date(Date.UTC(2026, 9, 15, 9, minute)).toISOString()
const record = (entries: ThreadRecordEntry[], threadId = 'one'): ThreadRecordData => ({ schema: 1, environmentId: 'demo', threadId, revision: 1, updatedAt: at(59), entries })
const entry = (id: string, kind: ThreadRecordEntry['kind'], rest: Partial<ThreadRecordEntry> = {}): ThreadRecordEntry => ({ id, kind, at: at(0), title: id, ...rest })
const button = (name: RegExp) => screen.getByRole('button', { name })
const open = async (name: RegExp) => { await userEvent.click(button(name)) }

describe('ThreadRecord', () => {
  it('shows the example that the skill ships', async () => {
    render(<ThreadRecord record={skillExample} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Export a report as CSV')
    expect(screen.getByRole('region', { name: 'Thread record' })).toBeTruthy()
    expect(screen.getByText('3 of 5 steps done')).toBeTruthy()
    expect(within(screen.getByRole('list', { name: 'Plan' })).getAllByRole('button').map(({ textContent }) => textContent!.trim())).toEqual([
      'Read the table’s column selection', 'Format the CSV Match the column order on screen', 'Check hidden fields Six export cases passed',
      'Verify the preview Compare the download with the table', 'Queued, step 5 Hand off the report',
    ])
    expect(within(screen.getByRole('list', { name: 'Done' })).getByRole('button').textContent).toContain('Visible columns match the table')
    // The council's groups, the decision, and both verdicts show before anything is opened.
    expect(within(screen.getByRole('list', { name: 'Votes' })).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Screen order  2 votes', 'Schema order  1 vote'])
    for (const text of ['Match the table on screen.', 'Round 1, changes requested, 1 finding', 'Round 2, approved', 'Developer · Sol · 4 min']) expect(screen.getByText(text)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open example.org' }).getAttribute('href')).toBe('https://example.org/reports/export')
    expect(screen.getByRole('link', { name: 'Open example.org' }).getAttribute('rel')).toBe('noopener noreferrer')

    await open(/^Review the CSV/)
    expect(screen.getByRole('list', { name: 'Findings' }).textContent).toBe('Hidden field left a delimiterShould · Accepted · Filter before joining columns.')
    await open(/^Which order/)
    expect(screen.getByRole('list', { name: 'Votes and reasons' }).textContent).toContain('DataSchema order · Keeps imports stable')
    expect(screen.getByText('Dissent: Data prefers stable imports.')).toBeTruthy()
    // The record has no token counts, so nothing stands in for them.
    expect(screen.getByText('1 item inside')).toBeTruthy()
    await open(/^Done Build the export/)
    expect(screen.queryByText('Tokens')).toBeNull()
    expect(within(screen.getByRole('list', { name: 'Work under Build the export' })).getByRole('button', { name: /^Done Check hidden fields/ })).toBeTruthy()
  })

  it('draws text as text, and says that it hid a link without repeating the address', async () => {
    const { container } = render(<ThreadRecord record={record([
      entry('p', 'prompt', { title: '<img src=x onerror=alert(1)>' }),
      entry('r', 'result', { title: 'Report', refs: { messageId: 'p', url: 'https://user:hunter2@example.org/' } }),
      entry('s', 'result', { title: 'Script', refs: { messageId: 'p', url: 'javascript:alert(1)' } }),
    ])} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('<img src=x onerror=alert(1)>')
    await open(/^Report Result/)
    await open(/^Script Result/)
    expect(container.querySelectorAll('img, a, script')).toHaveLength(0)
    expect(screen.getAllByText('Hidden, because its address is not safe to open')).toHaveLength(2)
    expect(container.innerHTML).not.toMatch(/hunter2|javascript:/)
  })

  it('says what is missing, and makes a control only for an entry that it has', async () => {
    render(<ThreadRecord record={record([
      entry('p', 'prompt', { refs: { forkOf: 'other-thread' } }),
      entry('vote', 'council', { refs: { messageId: 'p' }, council: { votes: [{ voter: 'A', choice: 'Yes' }] } }),
      entry('round', 'review-round', { refs: { messageId: 'p', subagentId: 'ghost' }, review: { round: 1, verdict: 'Needs thought', findings: [{ title: 'Slow' }] } }),
      entry('stray', 'note', { refs: { messageId: 'gone' } }),
    ])} />)
    expect(screen.getByText('other-thread, not in this record').tagName).toBe('DD')
    expect(screen.getByText('No decision recorded')).toBeTruthy()
    // An unknown verdict shows as written, and no mark judges it.
    expect(screen.getByText('Round 1, Needs thought, 1 finding')).toBeTruthy()
    expect(button(/^round/).querySelector('[data-glyph]')?.getAttribute('data-glyph')).toBe('plain')
    await open(/^round/)
    expect(screen.getByText('No resolution recorded')).toBeTruthy()
    expect(screen.getByText('ghost, not in this record')).toBeTruthy()
    await open(/^Unassigned work/)
    await open(/^stray/)
    expect(screen.getByText('gone, not in this record')).toBeTruthy()
  })

  it('keeps what the reader opened, and their focus, when updates arrive', async () => {
    const first = [
      entry('one', 'prompt'), entry('two', 'prompt', { at: at(5) }),
      entry('a', 'agent', { title: 'Build', detail: 'Long story', status: 'running', refs: { messageId: 'one' } }), entry('b', 'agent', { title: 'Test', status: 'done', refs: { messageId: 'one' } }),
    ]
    const { rerender } = render(<ThreadRecord record={record(first)} />)
    // It starts where work is under way.
    expect(button(/^one/).getAttribute('aria-expanded')).toBe('true')
    await userEvent.click(screen.getAllByRole('button', { name: /^Running Build/ }).at(-1)!)
    const row = document.activeElement
    rerender(<ThreadRecord record={record([
      ...first, entry('three', 'prompt', { at: at(9) }), entry('a2', 'agent', { title: 'Build', status: 'done', supersedes: 'a', refs: { messageId: 'one' } }),
      entry('b2', 'agent', { title: 'Test', status: 'running', supersedes: 'b', refs: { messageId: 'three' } }),
    ])} />)
    expect(screen.getByText('Long story')).toBeTruthy()
    expect(document.activeElement).toBe(row)
    expect(row?.isConnected).toBe(true)
    expect([/^one/, /^two/, /^three/].map(name => button(name).getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false'])

    rerender(<ThreadRecord record={record(first, 'another')} />)
    expect(screen.queryByText('Long story')).toBeNull()
  })

  it('folds the work under an agent into it, unless something there went wrong', async () => {
    const agent = (id: string, status: ThreadRecordEntry['status'], refs: ThreadRecordEntry['refs'], rest: Partial<ThreadRecordEntry> = {}) => entry(id, 'agent', { status, refs: { messageId: 'p', subagentId: id, ...refs }, ...rest })
    const calm = [entry('p', 'prompt'), agent('lead', 'done', {}), agent('helper', 'done', { parentId: 'lead' }), agent('deep', 'running', { parentId: 'helper' })]
    const { rerender } = render(<ThreadRecord record={record(calm)} />)
    expect(screen.queryByRole('button', { name: /^Done helper Agent/ })).toBeNull()
    // A link to it opens everything around it.
    await userEvent.click(within(screen.getByRole('list', { name: 'Now' })).getByRole('button'))
    expect(document.activeElement?.textContent).toMatch(/^ deep/)
    rerender(<ThreadRecord record={record([...calm, agent('broken', 'failed', { parentId: 'lead' }, { detail: 'Out of disk space' })], 'another')} />)
    expect(screen.getByText('Out of disk space')).toBeTruthy()
  })

  it('keeps the work under an agent open, and the focus in it, when the agent is revised', async () => {
    const agent = (id: string, refs: ThreadRecordEntry['refs'], rest: Partial<ThreadRecordEntry> = {}) => entry(id, 'agent', { status: 'running', ...rest, refs: { messageId: 'p', ...refs } })
    const first = [entry('p', 'prompt'), agent('lead', { subagentId: 'dev' }), agent('helper', { subagentId: 'test', parentId: 'dev' }, { detail: 'Half way' }), agent('other', { subagentId: 'x' })]
    const { rerender } = render(<ThreadRecord record={record(first)} />)
    await open(/^Running lead Agent/)
    await open(/^Running helper Agent/)
    const second = [...first, agent('lead again', { subagentId: 'dev' }, { status: 'done', supersedes: 'lead' })]
    rerender(<ThreadRecord record={record(second)} />)
    expect(within(screen.getByRole('list', { name: 'Work under lead again' })).getByText('Half way')).toBeTruthy()
    expect(document.activeElement).toBe(button(/^Running helper Agent/))
    // The old version has nothing inside now, so closing it leaves the work alone.
    await open(/^Revised lead Agent/)
    expect(screen.getByText('Half way')).toBeTruthy()

    // A row that only has the focus must not fold away with its neighbour either.
    button(/^Running other Agent/).focus()
    const row = document.activeElement
    rerender(<ThreadRecord record={record([...second, agent('lead third', { subagentId: 'dev' }, { supersedes: 'lead again' }), agent('other again', { subagentId: 'x' }, { supersedes: 'other' })])} />)
    expect(row?.isConnected).toBe(true)
    expect(document.activeElement).toBe(row)
  })

  it('keeps the focus on the same link when its row and the agent around it are both revised', async () => {
    const agent = (id: string, refs: ThreadRecordEntry['refs'], rest: Partial<ThreadRecordEntry> = {}) => entry(id, 'agent', { ...rest, refs: { messageId: 'p', ...refs } })
    const first = [entry('p', 'prompt'), entry('source', 'note', { refs: { messageId: 'p' } }), agent('lead', { subagentId: 'dev' }), agent('helper', { subagentId: 'test', parentId: 'dev', forkOf: 'source' })]
    const { rerender } = render(<ThreadRecord record={record(first)} />)
    await open(/^lead Agent/)
    await open(/^helper Agent/)
    button(/^source$/).focus()
    rerender(<ThreadRecord record={record([...first, agent('lead again', { subagentId: 'dev' }, { supersedes: 'lead' }), agent('helper again', { subagentId: 'test', parentId: 'dev' }, { supersedes: 'helper' })])} />)
    expect(button(/^helper again$/)).toBeTruthy()
    expect(document.activeElement).toBe(button(/^source$/))
  })

  it('keeps the focus on the link to an agent when that agent is revised', async () => {
    const agent = (id: string, rest: Partial<ThreadRecordEntry> = {}) => entry(id, 'agent', { ...rest, refs: { messageId: 'p', subagentId: 'dev' } })
    const first = [entry('p', 'prompt'), agent('lead'), entry('finding', 'note', { refs: { messageId: 'p', subagentId: 'dev' } }), entry('last', 'note', { refs: { messageId: 'p' } })]
    const { rerender } = render(<ThreadRecord record={record(first)} />)
    await open(/^finding/)
    button(/^lead$/).focus()
    rerender(<ThreadRecord record={record([...first, agent('lead again', { supersedes: 'lead' })])} />)
    expect(document.activeElement).toBe(button(/^lead again$/))
    await userEvent.tab()
    expect(document.activeElement).toBe(button(/^last/))
  })

  it('leaves the work under an agent closed when a link leads to its old version', async () => {
    const agent = (id: string, refs: ThreadRecordEntry['refs'], rest: Partial<ThreadRecordEntry> = {}) => entry(id, 'agent', { ...rest, refs: { messageId: 'p', ...refs } })
    render(<ThreadRecord record={record([
      entry('p', 'prompt'), agent('lead', { subagentId: 'dev' }), agent('lead again', { subagentId: 'dev' }, { supersedes: 'lead' }), agent('helper', { parentId: 'dev' }), entry('try', 'note', { refs: { messageId: 'p', forkOf: 'lead' } }),
    ])} />)
    await open(/^try/)
    await open(/^lead$/)
    expect(document.activeElement).toBe(button(/^Revised lead Agent/))
    expect(screen.queryByRole('button', { name: /^helper/ })).toBeNull()
  })

  it('keeps the focus on a plan step and a summary line while the plan moves on', () => {
    const step = (index: number, status: ThreadRecordEntry['status'], rest: Partial<ThreadRecordEntry> = {}) => entry(`s${index}`, 'plan-change', { title: `Step ${index}`, status, ...rest })
    const first = [entry('p', 'prompt'), ...Array.from({ length: 14 }, (_, index) => step(index + 1, index < 3 ? 'done' : index === 3 ? 'running' : 'queued')), entry('job', 'agent', { status: 'running' })]
    const { rerender } = render(<ThreadRecord record={record(first)} />)
    const plan = () => within(screen.getByRole('list', { name: 'Plan' }))
    plan().getByRole('button', { name: /Step 4$/ }).focus()
    const moved = [...first, ...[4, 5, 6, 7, 8, 9].map(index => step(index, 'done', { id: `s${index}-done`, supersedes: `s${index}` })), entry('job-done', 'agent', { title: 'job', status: 'done', supersedes: 'job' })]
    rerender(<ThreadRecord record={record(moved)} />)
    expect(document.activeElement).toBe(plan().getByRole('button', { name: /^Done Step 4$/ }))
    // Once the focus leaves, the plan goes back to the current step.
    act(() => button(/^Show all 14 steps/).focus())
    expect(plan().getAllByRole('button')[0]!.textContent).toContain('Step 9')

    // Two entries revise one step. The focus stays with the one that had it.
    const two = [...first, step(1, 'done', { id: 'other', title: 'Other', supersedes: 's4' }), step(1, 'running', { id: 'mine', title: 'Mine', supersedes: 's4' })]
    rerender(<ThreadRecord record={record(two)} />)
    plan().getByRole('button', { name: /Mine$/ }).focus()
    rerender(<ThreadRecord record={record([...two, step(1, 'done', { id: 'mine again', title: 'Mine again', supersedes: 'mine' })])} />)
    expect(document.activeElement).toBe(plan().getByRole('button', { name: /Mine again$/ }))

    rerender(<ThreadRecord record={record(first)} />)
    within(screen.getByRole('list', { name: 'Now' })).getByRole('button').focus()
    rerender(<ThreadRecord record={record(moved)} />)
    expect(document.activeElement).toBe(within(screen.getByRole('list', { name: 'Done' })).getByRole('button'))
  })

  it('shows a result that has no status, without calling it done', () => {
    render(<ThreadRecord record={record([entry('p', 'prompt'), entry('Two of three pages load', 'result', { refs: { messageId: 'p' } })])} />)
    expect(within(screen.getByRole('list', { name: 'Results' })).getByRole('button').textContent).toContain('Two of three pages load')
    expect(screen.queryByRole('list', { name: 'Done' })).toBeNull()
  })

  it('names a goal that work branched from, which has no place to go to', async () => {
    render(<ThreadRecord record={record([entry('Send reminders', 'goal'), entry('p', 'prompt'), entry('try', 'decision', { refs: { messageId: 'p', forkOf: 'Send reminders' } })])} />)
    await open(/^try/)
    expect(screen.getByText('Fork of').nextElementSibling?.textContent).toBe('Send reminders')
    expect(screen.queryByRole('button', { name: 'Send reminders' })).toBeNull()
  })

  it('goes to a revision, a plan step, and a folded version, and puts focus there', async () => {
    render(<ThreadRecord record={record([
      entry('old', 'prompt'), entry('new', 'prompt', { at: at(5), supersedes: 'old' }),
      entry('s1', 'plan-change', { title: 'Step one', status: 'queued', refs: { messageId: 'old' } }), entry('s2', 'plan-change', { title: 'Step two', status: 'queued', refs: { messageId: 'old' } }),
      entry('s1b', 'plan-change', { title: 'Step one', detail: 'Finished early', status: 'done', supersedes: 's1', refs: { messageId: 'old' } }), entry('s2b', 'plan-change', { title: 'Step two', status: 'done', supersedes: 's2', refs: { messageId: 'new' } }),
    ])} />)
    await open(/^old$/)
    expect(document.activeElement).toBe(button(/^old Oct 15/))
    expect(screen.getByRole('button', { name: '2 earlier versions' })).toBeTruthy()
    await userEvent.click(within(screen.getByRole('list', { name: 'Plan' })).getAllByRole('button')[0]!)
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement?.textContent).toContain('Step one')
    await userEvent.click(within(document.activeElement!.parentElement!).getByRole('button', { name: 'Step one' }))
    expect(document.activeElement?.textContent).toContain('Step one')
    expect(document.activeElement?.closest('li')?.hasAttribute('data-superseded')).toBe(true)
  })

  it('opens a long thread on its newest prompts, and adds earlier ones on request', async () => {
    const many = Array.from({ length: 120 }, (_, index) => entry(`prompt-${index}`, 'prompt', { at: at(index) }))
    const prompts = () => within(screen.getByRole('list', { name: 'Prompts' })).getAllByRole('heading').map(heading => heading.textContent!.split(' ')[0])
    const { rerender } = render(<ThreadRecord record={record(many)} />)
    expect([prompts().length, prompts()[0]]).toEqual([50, 'prompt-70'])
    // A new prompt joins the end, and pushes none out at the start.
    rerender(<ThreadRecord record={record([...many, entry('prompt-120', 'prompt', { at: at(120) })])} />)
    expect([prompts().length, prompts()[0]]).toEqual([51, 'prompt-70'])
    await open(/^Show 50 earlier of 70/)
    expect(prompts()[0]).toBe('prompt-20')
    expect(document.activeElement?.textContent).toContain('prompt-20')
    cleanup()
    render(<ThreadRecord record={record([...many, entry('run', 'agent', { status: 'running', refs: { messageId: 'prompt-3' } })])} />)
    expect(button(/^prompt-3 /).getAttribute('aria-expanded')).toBe('true')
  })

  it('folds a long plan around the current step', async () => {
    const steps = Array.from({ length: 14 }, (_, index) => entry(`s${index + 1}`, 'plan-change', { title: `Step ${index + 1}`, status: index < 8 ? 'done' : index === 13 ? 'blocked' : 'queued' }))
    render(<ThreadRecord record={record([entry('p', 'prompt'), ...steps])} />)
    const plan = () => within(screen.getByRole('list', { name: 'Plan' })).getAllByRole('button').map(({ textContent }) => /Step \d+/.exec(textContent!)![0])
    expect(plan()).toEqual(['Step 8', 'Step 9', 'Step 10', 'Step 11', 'Step 12', 'Step 13'])
    // A step that is folded away and needs help shows beside the plan.
    expect(within(screen.getByRole('list', { name: 'Needs attention' })).getByRole('button').textContent).toContain('Step 14')
    await open(/^Show all 14 steps/)
    expect(plan()).toHaveLength(14)
  })

  it('says how fresh the record is, and holds the graph of its host', () => {
    const { rerender } = render(<ThreadRecord record={skillExample} graph={<p>My graph</p>} />)
    expect(screen.getByRole('status').textContent).toBe('Saved')
    expect(screen.getByText('My graph')).toBeTruthy()
    for (const [freshness, text] of [['streamed', 'Live'], ['stale', 'Updates stopped. This may be out of date.'], ['partial', 'Part of this thread is missing.']] as const) {
      rerender(<ThreadRecord record={skillExample} freshness={freshness} />)
      expect(screen.getByRole('status').textContent).toBe(text)
    }
  })

  it('shows what it can of a record with bad dates or no entries', () => {
    render(<ThreadRecord record={{ ...record([entry('p', 'prompt', { at: 'soon' }), entry('a', 'agent', { refs: { messageId: 'p' }, agent: { role: 'Tester', startedAt: 'x', endedAt: at(1) } })]), updatedAt: 'never' }} />)
    expect(screen.getByText('Tester')).toBeTruthy()
    cleanup()
    // A browser reads this as a date, and nothing of the rest reaches the page.
    const { container } = render(<ThreadRecord record={{ ...record([]), updatedAt: '2026-10-15 09:00:00Z (\u202Eevil)' }} />)
    expect(container.querySelector('time')?.dateTime).toBe('2026-10-15T09:00:00.000Z')
    cleanup()
    render(<ThreadRecord record={record([])} freshness="partial" />)
    expect(screen.getByText('Nothing is recorded yet.')).toBeTruthy()
  })

  it('draws on a server without a style of its own', () => {
    const html = renderToString(<ThreadRecord record={skillExample} />)
    expect(html).toContain('Match the table on screen.')
    expect(html).not.toMatch(/<style| style=/)
  })
})
