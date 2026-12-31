import { describe, expect, it } from 'vitest'

import { cleanText, readThread, safeLink, versionsOf } from '../src/lib/thread-record.js'
import type { ThreadItem, ThreadRecordData, ThreadRecordEntry } from '../src/lib/thread-record.js'

const at = (minute: number, day = 15) => new Date(Date.UTC(2026, 9, day, 9, minute)).toISOString()
const record = (entries: ThreadRecordEntry[]): ThreadRecordData => ({ schema: 1, environmentId: 'demo', threadId: 'one', revision: 1, updatedAt: at(59), entries })
const entry = (id: string, kind: ThreadRecordEntry['kind'], rest: Partial<ThreadRecordEntry> = {}): ThreadRecordEntry => ({ id, kind, at: at(0), title: id, ...rest })
const shape = (items: readonly ThreadItem[]): unknown[] => items.map(item => item.children.length > 0 ? [item.entry.id, shape(item.children)] : item.entry.id)
const flat = (items: readonly ThreadItem[]): string[] => items.flatMap(item => [item.entry.id, ...flat(item.children)])

describe('safeLink', () => {
  it.each([
    ['https://example.org/reports/export', 'https://example.org/reports/export', 'example.org'],
    ['http://example.org', 'http://example.org/', 'example.org'],
    // A lookalike letter shows as punycode, so the reader sees that it is not the plain name.
    ['https://exаmple.org/a', 'https://xn--exmple-4nf.org/a', 'xn--exmple-4nf.org'],
    ['t3-thread://v2/env-1/thread_2', 't3-thread://v2/env-1/thread_2', 'T3 thread'],
  ])('keeps %s', (value, href, label) => {
    expect(safeLink(value)).toEqual({ href, label })
  })

  it.each([
    'javascript:alert(1)', 'java\nscript:alert(1)', ' https://example.org/', 'https://exam\tple.org/', 'https://example.org/a\nb', 'data:text/html,hi', 'file:///etc/passwd',
    'https://user:pass@example.org/', 'https://user@example.org/', 'https://example.org/?token=1', 'https://example.org/#top', 'https://example.org\\@evil.example/', 'https://example.org\\evil', 'https://example.org/a\\b', 'https://example.org/?', 'https://example.org/#', 'https://example.org/ok%E2%81%A0', '//example.org/a', '/local',
    'https://example.org/%0d%0aSet-Cookie', 'https://example.org/%E2%80%AEgnp.exe', 'https://example.org/%', 'https://example.org/%00', `https://example.org/${'a'.repeat(2048)}`,
    't3-thread://v1/env/thread', 't3-thread://v2/env', 't3-thread://v2/env/thread/more', 't3-thread://v2/../thread', 't3-thread://v2/env/%2e%2e%2fother', 't3-thread://v2/env/thread?x=1', 'T3-thread://v2/env/thread',
    '', null, 7, {},
  ])('refuses %j', (value) => {
    expect(safeLink(value)).toBeNull()
  })
})

describe('cleanText', () => {
  it('shows a mark for characters that hide or reorder text, and keeps the rest', () => {
    expect(cleanText('safe\u202Egnp.exe \u2066x\u2069 a\u200Bb\uFEFF \u0007\uD800')).toBe('safe\uFFFDgnp.exe \uFFFDx\uFFFD a\uFFFDb\uFFFD \uFFFD\uFFFD')
    // Each of these is invisible: a tag, a word joiner, a soft hyphen, a filler, and a variation mark that no emoji uses.
    expect(cleanText('a\u{E0068}b\u2060c\u00ADd\u3164e\u{E0101}')).toBe('a\uFFFDb\uFFFDc\uFFFDd\uFFFDe\uFFFD')
    expect(cleanText('one\ttwo\r\nthree\u2028four')).toBe('one two three four')
    expect(cleanText('<b>Zoë</b> שלום 👩‍💻 ❤️ می‌خواهم')).toBe('<b>Zoë</b> שלום 👩‍💻 ❤️ می‌خواهم')
  })
})

describe('readThread', () => {
  it('groups work under the prompt that it names, in time order, and leaves the rest unassigned', () => {
    const { groups } = readThread(record([
      entry('late', 'prompt', { at: at(30) }),
      entry('early', 'prompt', { at: at(10), refs: { messageId: 'm1' } }),
      entry('a', 'note', { refs: { messageId: 'late' } }),
      entry('b', 'note', { refs: { messageId: 'm1' } }),
      entry('no-prompt', 'note'),
      entry('lost', 'note', { refs: { messageId: 'gone' } }),
    ]))
    expect(groups.map(({ prompt, items }) => [prompt?.entry.id, shape(items)])).toEqual([['early', ['b']], ['late', ['a']], [undefined, ['no-prompt', 'lost']]])
    expect(groups[2]!.items.map(({ unknown }) => unknown.prompt)).toEqual([undefined, 'gone'])
  })

  it('nests work under the agent that started it', () => {
    const { groups } = readThread(record([
      entry('p', 'prompt'),
      entry('lead', 'agent', { refs: { messageId: 'p', subagentId: 'dev' } }),
      entry('tests', 'agent', { refs: { messageId: 'p', subagentId: 'test', parentId: 'dev' } }),
      entry('result', 'result', { refs: { messageId: 'p', parentId: 'test' } }),
      entry('review', 'review-round', { refs: { messageId: 'p', subagentId: 'test' }, review: { round: 1, verdict: 'approve', findings: [] } }),
    ]))
    expect(shape(groups[0]!.items)).toEqual([['lead', [['tests', ['result']]]], 'review'])
    // The review names an agent, but not a parent, so it stays where it is and points to that agent.
    expect(groups[0]!.items[1]!.agent?.entry.id).toBe('tests')
  })

  it('shows each entry exactly once, whatever its references say', () => {
    const chain = Array.from({ length: 3000 }, (_, index) => entry(`deep-${index}`, 'agent', { refs: { messageId: 'p', subagentId: `d${index}`, parentId: `d${index - 1}` } }))
    const entries = [
      entry('p', 'prompt', { refs: { parentId: 'x' } }), entry('q', 'prompt'),
      entry('x', 'agent', { refs: { messageId: 'p', subagentId: 'x', parentId: 'y' } }),
      entry('y', 'agent', { refs: { messageId: 'p', subagentId: 'y', parentId: 'x' } }),
      entry('self', 'agent', { refs: { messageId: 'p', subagentId: 'self', parentId: 'self' } }),
      entry('under-cycle', 'note', { refs: { messageId: 'p', parentId: 'y' } }),
      entry('orphan', 'note', { refs: { messageId: 'p', parentId: 'nobody' } }),
      entry('elsewhere', 'note', { refs: { messageId: 'q', parentId: 'x' } }),
      entry('old', 'agent', { refs: { messageId: 'q', subagentId: 'again' } }),
      entry('new', 'agent', { refs: { messageId: 'q', subagentId: 'again' }, supersedes: 'old' }),
      entry('child', 'note', { refs: { messageId: 'q', parentId: 'again' } }),
      entry('constructor', 'note', { refs: { messageId: '__proto__', parentId: 'toString' } }),
      ...chain,
    ]
    const { groups } = readThread(record(entries))
    const shown = groups.flatMap(({ prompt, items }) => [...prompt ? [prompt.entry.id] : [], ...flat(items)])
    expect(shown.toSorted()).toEqual(entries.map(({ id }) => id).toSorted())
    // A parent under another prompt is named, not moved.
    expect(groups[1]!.items[0]!.parent?.entry.id).toBe('x')
    expect(shape(groups[1]!.items)).toEqual(['elsewhere', 'old', ['new', ['child']]])
  })

  it('links revisions and forks only where the record names a known entry', () => {
    const { groups } = readThread(record([
      entry('one', 'prompt'), entry('two', 'prompt', { at: at(1), supersedes: 'one' }), entry('three', 'prompt', { at: at(2), refs: { forkOf: 'one' } }), entry('four', 'prompt', { at: at(3), refs: { forkOf: 'other-thread' } }),
    ]))
    const [one, two, three, four] = groups.map(({ prompt }) => prompt!)
    expect([one!.revisedBy, one!.forks, two!.revises, three!.forkOf, four!.forkOf]).toEqual([[two], [three], one, one, undefined])
    expect([one, two, three, four].map(item => item!.superseded)).toEqual([true, false, false, false])
  })

  it('reports the goal and the current, next, stuck, and finished work, without what was replaced', () => {
    const entries = [
      entry('goal', 'prompt', { at: at(1) }), entry('goal-2', 'prompt', { at: at(2), supersedes: 'goal' }), entry('older', 'prompt'),
      entry('old-run', 'agent', { status: 'running' }), entry('plan-1', 'plan-change', { status: 'done' }), entry('plan-old', 'plan-change', { status: 'queued' }), entry('plan-2', 'plan-change', { status: 'queued', supersedes: 'plan-old' }),
      entry('done-run', 'agent', { status: 'done', supersedes: 'old-run' }), entry('failed', 'agent', { status: 'failed' }), entry('blocked', 'agent', { status: 'blocked' }),
    ]
    const ids = (items: readonly ThreadItem[]) => items.map(item => item.entry.id)
    const { goal, now, next, problems, done, steps } = readThread(record(entries)).overview
    expect({ goal: goal?.entry.id, now: ids(now), next: ids(next), problems: ids(problems), done: ids(done), steps: ids(steps) }).toEqual({
      goal: 'goal-2', now: [], next: ['plan-2'], problems: ['failed', 'blocked'], done: ['done-run', 'plan-1'], steps: ['plan-1', 'plan-2'],
    })
    // A result says what was achieved, so it stands for the steps that led to it. One without a status is still a result.
    const results = [entry('first', 'result', { status: 'done' }), entry('open', 'result'), entry('second', 'delivery', { status: 'done' })]
    expect(ids(readThread(record([...entries, ...results])).overview.done)).toEqual(['second', 'open', 'first'])
  })

  it('keeps a revised step in its place, and leaves out a cancelled one', () => {
    const { steps } = readThread(record([
      entry('p', 'prompt'), entry('one', 'plan-change', { status: 'queued' }), entry('two', 'plan-change', { status: 'queued' }), entry('three', 'plan-change', { status: 'queued' }),
      entry('three-off', 'plan-change', { status: 'cancelled', supersedes: 'three' }), entry('one-run', 'plan-change', { status: 'running', supersedes: 'one' }), entry('one-done', 'plan-change', { status: 'done', supersedes: 'one-run' }),
      // Not an earlier entry, so it replaces nothing.
      entry('loop', 'plan-change', { status: 'queued', supersedes: 'later' }), entry('later', 'plan-change', { status: 'queued', supersedes: 'loop' }),
    ])).overview
    expect(steps.map(item => item.entry.id)).toEqual(['one-done', 'two', 'later'])
  })

  it('takes the goal from the newest goal entry, and keeps goals out of the unassigned work', () => {
    const { groups, overview } = readThread(record([
      entry('p', 'prompt'), entry('goal-1', 'goal', { status: 'running' }), entry('goal-2', 'goal', { supersedes: 'goal-1' }), entry('goal-3', 'goal', { supersedes: 'goal-2', refs: { messageId: 'p' } }),
    ]))
    expect([overview.goal?.entry.id, overview.earlierGoals.map(item => item.entry.id), overview.now]).toEqual(['goal-3', ['goal-2', 'goal-1'], []])
    expect(groups.map(({ prompt, items }) => [prompt?.entry.id, items])).toEqual([['p', []]])
  })

  it('cleans every string that it returns, and drops a link that is not safe', () => {
    const { groups } = readThread(record([entry('p', 'prompt', {
      title: 'a\u202Eb', refs: { url: 'https://example.org/\u202Ea' },
    }), entry('r', 'review-round', { refs: { messageId: 'p', url: 'https://example.org/a' }, review: { round: 1, verdict: 'x\u0000', findings: [{ title: 'y\u2066', resolution: 'z\u200B' }] } })]))
    const [{ prompt, items: [review] }] = groups as [typeof groups[0]]
    expect([prompt!.entry.title, prompt!.link, prompt!.linkRefused]).toEqual(['a\uFFFDb', null, true])
    expect([review!.entry.review, review!.link?.href, review!.linkRefused]).toEqual([{ round: 1, verdict: 'x\uFFFD', findings: [{ title: 'y\uFFFD', resolution: 'z\uFFFD' }] }, 'https://example.org/a', false])
  })

  it('cleans the names that it does not know', () => {
    const [{ items }] = readThread(record([entry('n', 'note', { supersedes: 's\u202E', refs: { messageId: 'm\u202E', subagentId: 'a\u202E', parentId: 'p\u202E', forkOf: 'f\u202E' } })])).groups as [ReturnType<typeof readThread>['groups'][0]]
    expect(items[0]!.unknown).toEqual({ revises: 's\uFFFD', prompt: 'm\uFFFD', agent: 'a\uFFFD', parent: 'p\uFFFD', forkOf: 'f\uFFFD' })
  })

  it('keeps work under an agent that was revised, and knows its earlier versions', () => {
    const { groups } = readThread(record([
      entry('p', 'prompt'), entry('lead', 'agent', { refs: { messageId: 'p', subagentId: 'dev' } }), entry('child', 'note', { refs: { messageId: 'p', parentId: 'dev' } }),
      entry('lead-2', 'agent', { supersedes: 'lead', refs: { messageId: 'p', subagentId: 'dev' } }), entry('lead-3', 'agent', { supersedes: 'lead-2', refs: { messageId: 'p', subagentId: 'dev' } }),
    ]))
    expect(shape(groups[0]!.items)).toEqual(['lead', 'lead-2', ['lead-3', ['child']]])
    expect(versionsOf(groups[0]!.items[2]!)).toEqual(groups[0]!.items.map(({ key }) => key).reverse())
  })

  it('gives entries that share an id their own keys', () => {
    const { groups } = readThread(record([entry('p', 'prompt'), entry('p', 'prompt'), entry('p', 'note')]))
    expect(new Set(groups.flatMap(({ prompt, items }) => [...prompt ? [prompt.key] : [], ...items.map(({ key }) => key)])).size).toBe(3)
    // Whatever an id says, it is never the key of another entry or of the unassigned work.
    const hostile = readThread(record([entry('#unassigned', 'prompt'), entry('unassigned', 'prompt'), entry('a', 'prompt'), entry('a', 'prompt'), entry('a#3', 'prompt'), entry('#3', 'prompt'), entry('n', 'note')])).groups
    expect(new Set(hostile.map(({ key }) => key)).size).toBe(7)
  })
})
