// @vitest-environment happy-dom
import { cleanup, render, screen, within } from '@testing-library/react'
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
    await open(/^Report/)
    await open(/^Script/)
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
    render(<ThreadRecord record={record([])} freshness="partial" />)
    expect(screen.getByText('Nothing is recorded yet.')).toBeTruthy()
  })

  it('draws on a server without a style of its own', () => {
    const html = renderToString(<ThreadRecord record={skillExample} />)
    expect(html).toContain('Match the table on screen.')
    expect(html).not.toMatch(/<style| style=/)
  })
})
