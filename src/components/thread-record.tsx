'use client'

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ComponentProps, KeyboardEvent, ReactNode, RefObject } from 'react'

import { cx } from '../lib/cx.js'
import { ChevronIcon } from '../lib/icons.js'
import { KeepPlace } from '../lib/keep-place.js'
import { readThread, versionsOf } from '../lib/thread-record.js'
import type { Thread, ThreadGroup, ThreadItem, ThreadLink, ThreadRecordAgent, ThreadRecordCouncil, ThreadRecordData, ThreadRecordReview } from '../lib/thread-record.js'
import { Button } from './button.js'
import { Badge, StatusLine } from './display.js'

export type ThreadRecordFreshness = 'saved' | 'streamed' | 'stale' | 'partial'

export interface ThreadRecordProps extends Omit<ComponentProps<'section'>, 'title' | 'children'> {
  /** A version 1 record that its source has validated. */
  record: ThreadRecordData
  /** How current and complete the host knows the record to be. */
  freshness?: ThreadRecordFreshness | undefined
  /** Names the section. The heading is the thread's current goal. */
  label?: string | undefined
  headingLevel?: 2 | 3 | undefined
  /** The host's own graph of the thread, between the summary and the prompts. */
  graph?: ReactNode | undefined
}

/** The width from which the prompts and the chosen one's work sit side by side. */
const wideFrom = 640
/** How many prompts show at first, and how many more each press adds. */
const page = 50
/** The longest plan that shows whole. A longer one opens on the steps around the current one. */
const shortPlan = 6
/** The longest plan with a mark for each step beside its count. */
const markedSteps = 40
/** How many items each list in the summary shows. */
const few = 3

// Maps, because a record from a later version can hold a word that is not here.
const kinds = new Map<string, string>([
  ['goal', 'Goal'], ['prompt', 'Prompt'], ['plan-change', 'Plan'], ['agent', 'Agent'], ['handoff', 'Handoff'], ['decision', 'Decision'], ['review-round', 'Review'],
  ['council', 'Council'], ['delivery', 'Evidence'], ['note', 'Note'], ['result', 'Result'],
])
const statuses = new Map<string, string>([['queued', 'Queued'], ['running', 'Running'], ['blocked', 'Blocked'], ['done', 'Done'], ['failed', 'Failed'], ['cancelled', 'Cancelled']])
/** The two verdicts that the skill's own reviews give, short and in full. Any other shows as it was written. */
const verdicts = new Map<string, readonly [short: string, full: string]>([['approve', ['Approved', 'approved']], ['changes', ['Changes', 'changes requested']]])

const utc = { timeZone: 'UTC', hourCycle: 'h23' } as const
const clock = new Intl.DateTimeFormat('en-US', { ...utc, hour: '2-digit', minute: '2-digit' })
const day = new Intl.DateTimeFormat('en-US', { ...utc, month: 'short', day: 'numeric' })
const moment = new Intl.DateTimeFormat('en-US', { ...utc, month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const capital = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1)
const join = (...parts: (string | false | undefined)[]): string => parts.filter(Boolean).join(' · ')
const plural = (count: number, noun: string): string => `${count.toLocaleString('en-US')} ${noun}${count === 1 ? '' : 's'}`

/** A time in UTC, with its day when that differs from the day of `after`. A date that does not parse shows nothing. */
function Time({ at, after, full = false }: { at: string, after?: string | undefined, full?: boolean }) {
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return null
  const iso = date.toISOString()
  const text = full ? `${moment.format(date)} UTC` : after?.slice(0, 10) === iso.slice(0, 10) ? clock.format(date) : `${day.format(date)}, ${clock.format(date)}`
  return <time dateTime={iso} title={full ? undefined : `${moment.format(date)} UTC`}>{text}</time>
}

const duration = ({ startedAt, endedAt }: ThreadRecordAgent): string => {
  const seconds = Math.round((Date.parse(endedAt ?? '') - Date.parse(startedAt ?? '')) / 1000)
  if (!(seconds >= 0)) return ''
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  return [`${Math.floor(minutes / 60)} h`, minutes % 60 > 0 && `${minutes % 60} min`].filter(Boolean).join(' ')
}

type Glyph = 'queued' | 'running' | 'blocked' | 'done' | 'failed' | 'cancelled' | 'changes' | 'revised' | 'plain'

const drawings: Readonly<Record<Glyph, ReactNode>> = {
  done: <path d="m5 8.25 2 2 4-4.5" />,
  changes: <path d="M5 8h6M8.75 5.5 11.25 8l-2.5 2.5" />,
  running: <circle cx="8" cy="8" r="2.25" fill="currentColor" stroke="none" />,
  blocked: <path d="M6.5 5.75v4.5M9.5 5.75v4.5" />,
  failed: <path d="m5.75 5.75 4.5 4.5M10.25 5.75l-4.5 4.5" />,
  cancelled: <path d="M5.25 8h5.5" />,
  queued: null, revised: null, plain: null,
}

/** What the glyph shows, in a word: the entry's own status, or what its review decided. */
const stateOf = ({ superseded, entry: { status, review } }: ThreadItem): readonly [glyph: Glyph, word: string | undefined] => {
  if (superseded) return ['revised', 'Revised']
  const word = status === undefined ? undefined : statuses.get(status)
  if (status !== undefined && word !== undefined) return [status, word]
  if (review?.verdict === 'approve') return ['done', undefined]
  if (review?.verdict === 'changes') return ['changes', undefined]
  return ['plain', undefined]
}

/** A mark on the timeline. A verdict has no word here, because the line under the title says it. */
function StateGlyph({ glyph, word, number }: { glyph: Glyph, word: string | undefined, number?: number | undefined }) {
  if (glyph === 'queued' && number !== undefined) return <span className="fg-thread-record__glyph" data-glyph={glyph}><span className="fg-sr-only">Queued, step </span>{number}</span>
  return (
    <span className="fg-thread-record__glyph" data-glyph={glyph} {...word === undefined ? { 'aria-hidden': true } : { 'role': 'img', 'aria-label': word }}>
      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawings[glyph]}</svg>
    </span>
  )
}

/** A word only for what needs one: an exception must not hang on a small mark. */
function Exception({ status }: { status: string | undefined }) {
  if (status === 'failed') return <Badge tone="danger">Failed</Badge>
  return status === 'blocked' ? <Badge tone="warning">Blocked</Badge> : null
}

type Go = (item: ThreadItem) => void

interface Fact { term: string, text?: string | undefined, at?: string | undefined, items?: readonly ThreadItem[] | undefined }

/** What an entry says about itself, and the entries it names. Only what the record holds. */
const factsOf = ({ entry: { at, agent, refs, kind }, unknown, ...item }: ThreadItem): Fact[] => {
  const named = (term: string, items: readonly (ThreadItem | undefined)[], id?: string): Fact | false => {
    const known = items.filter(target => target !== undefined)
    return known.length > 0 ? { term, items: known } : id !== undefined && { term, text: `${id}, not in this record` }
  }
  const text = (term: string, value: string | undefined): Fact | false => value !== undefined && { term, text: value }
  return [
    named('Revises', [item.revises], unknown.revises),
    named('Revised by', item.revisedBy),
    named('Fork of', [item.forkOf], unknown.forkOf),
    named('Forks', item.forks),
    kind !== 'agent' && named('Agent', [item.agent], unknown.agent),
    named('Started by', [item.parent], unknown.parent),
    named('Prompt', [], unknown.prompt),
    text('Tokens', agent?.tokens?.toLocaleString('en-US')),
    agent?.startedAt !== undefined && { term: 'Started', at: agent.startedAt },
    agent?.endedAt !== undefined && { term: 'Ended', at: agent.endedAt },
    at !== agent?.endedAt && { term: 'Recorded', at },
    text('Run', refs?.runId),
    text('Plan', refs?.planId),
    item.linkRefused && { term: 'Link', text: 'Hidden, because its address is not safe to open' },
  ].filter(fact => fact !== false)
}

/** What a control in the summary stands for, so that the focus follows it to the version that replaces it. */
const placeOf = (area: string, item: ThreadItem): string => versionsOf(item).map(key => `${area} ${key}`).join('\n')

function Facts({ facts, of, go }: { facts: readonly Fact[], of: ThreadItem, go: Go }) {
  return (
    <dl className="fg-thread-record__facts">
      {facts.map(({ term, text, at, items }) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>
            {/* A goal has no place in the timeline to go to. */}
            {/* The place in the list names each, because the version of an agent that a link leads to can change. */}
            {items?.map((item, index) => item.group === ''
              ? <span key={index}>{item.entry.title}</span>
              : <button key={index} type="button" className="fg-thread-record__jump" data-place={`${of.key} ${term} ${index}`} onClick={() => go(item)}>{item.entry.title}</button>)}
            {at === undefined ? null : <Time at={at} full />}
            {text}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Findings({ findings }: ThreadRecordReview) {
  if (findings.length === 0) return null
  return (
    <ul role="list" aria-label="Findings" className="fg-thread-record__points">
      {findings.map(({ title, severity, outcome, resolution }, index) => (
        <li key={index}>
          <p>{title}</p>
          <p className="fg-thread-record__quiet">{join(severity && capital(severity), outcome && capital(outcome), resolution ?? 'No resolution recorded')}</p>
        </li>
      ))}
    </ul>
  )
}

/** Short to look at, such as "1 · Changes", and whole to hear. */
function Verdict({ round, verdict, findings }: ThreadRecordReview) {
  const [short, full] = verdicts.get(verdict) ?? [verdict, verdict]
  const found = findings.length > 0 && plural(findings.length, 'finding')
  return <><span aria-hidden="true">{join(String(round), short, found)}</span><span className="fg-sr-only">{[`Round ${round}`, full, found].filter(Boolean).join(', ')}</span></>
}

/**
 * The votes by choice, a mark for each. The words must match exactly, so nothing here decides that two choices mean the same.
 * `full` adds each voter's reason.
 */
function Votes({ votes, full = false }: { votes: ThreadRecordCouncil['votes'], full?: boolean }) {
  const choices = new Map<string, typeof votes[number][]>()
  for (const vote of votes) {
    const group = choices.get(vote.choice)
    if (group) group.push(vote)
    else choices.set(vote.choice, [vote])
  }
  const sorted = [...choices].sort(([, a], [, b]) => b.length - a.length)
  return (
    <ul role="list" aria-label={full ? 'Votes and reasons' : 'Votes'} className={full ? 'fg-thread-record__points' : 'fg-thread-record__votes'}>
      {full
        ? votes.map(({ voter, choice, reason }, index) => <li key={index}><p>{voter}</p><p className="fg-thread-record__quiet">{join(choice, reason)}</p></li>)
        : sorted.map(([choice, group], index) => (
            <li key={choice} data-most={index === 0 && group.length > (sorted[1]?.[1].length ?? 0) ? '' : undefined}>
              <span>{choice}</span>{' '}
              <span className="fg-thread-record__pips" aria-hidden="true">{group.map((_, pip) => <span key={pip} className="fg-thread-record__pip" />)}</span>{' '}
              <span className="fg-thread-record__count">{group.length}<span className="fg-sr-only">{group.length === 1 ? ' vote' : ' votes'}</span></span>
            </li>
          ))}
    </ul>
  )
}

/** What the reader must see without opening the row: who, the verdict, the decision, the result, or what went wrong. */
const outcomeOf = ({ entry: { kind, status, detail, agent, council } }: ThreadItem): string[] => {
  const shown = kind === 'decision' || kind === 'result' || status === 'failed' || status === 'blocked'
  const lines = [agent && join(agent.role, agent.model, duration(agent)), council && (council.decision ?? 'No decision recorded'), shown && detail]
  return lines.flatMap(line => line ? [line] : [])
}

interface View {
  go: Go
  expanded: ReadonlySet<string>
  /** Agents whose work shows. A revision shows it too. */
  inside: ReadonlySet<string>
  toggle: Go
  /** Keeps a row, and what holds it, from folding away. */
  reveal: Go
  /** Replaced entries that show, though their neighbours are replaced too. */
  unfolded: ReadonlySet<string>
  fold: (keys: readonly string[], open: boolean) => void
  moved: string | undefined
}

/** Whether it or anything under it failed or is blocked, and nothing replaced that. */
const troubled = (item: ThreadItem): boolean => (wentWrong(item) && !item.superseded) || item.children.some(troubled)

function Row({ item, ...view }: { item: ThreadItem } & View) {
  const id = useId()
  const { key, entry, superseded, children, link } = item
  const [glyph, word] = stateOf(item)
  // Work that was replaced keeps its line. What it said is one press away.
  const outcome = superseded ? [] : outcomeOf(item)
  const open = view.expanded.has(key)
  // The work under an agent opens with it. What went wrong there never waits for that.
  const nested = children.length > 0 && (versionsOf(item).some(version => view.inside.has(version)) || children.some(troubled))
  return (
    <li className="fg-thread-record__item" data-superseded={superseded ? '' : undefined}>
      <div className="fg-thread-record__head" data-place={key} onFocus={() => view.reveal(item)}>
        <button type="button" className="fg-thread-record__row" aria-expanded={open} aria-controls={open ? id : undefined} data-moved={view.moved === key ? '' : undefined} onClick={() => view.toggle(item)}>
          <StateGlyph glyph={glyph} word={word} />{' '}
          <span className="fg-thread-record__name">{entry.title}</span>{' '}
          {superseded ? null : <><Exception status={entry.status} />{' '}</>}
          <span className="fg-thread-record__kind">{join(superseded && wentWrong(item) && statuses.get(entry.status!), kinds.get(entry.kind) ?? 'Other')}</span>
          <ChevronIcon />
        </button>
        {entry.council && !superseded ? <Votes votes={entry.council.votes} /> : null}
        {entry.review && !superseded ? <p className="fg-thread-record__outcome"><Verdict {...entry.review} /></p> : null}
        {outcome.map((line, index) => <p key={index} className="fg-thread-record__outcome" data-decided={entry.council || entry.kind === 'decision' ? '' : undefined}>{line}</p>)}
        {link ? <p className="fg-thread-record__outcome"><Out link={link} /></p> : null}
        {open
          ? (
              <div id={id} className="fg-thread-record__more">
                {superseded ? <>{entry.review ? <p><Verdict {...entry.review} /></p> : null}{outcomeOf(item).map((line, index) => <p key={index}>{line}</p>)}</> : null}
                {entry.detail !== undefined && !outcomeOf(item).includes(entry.detail) ? <p>{entry.detail}</p> : null}
                {entry.review ? <Findings {...entry.review} /> : null}
                {entry.council ? <Votes votes={entry.council.votes} full /> : null}
                {entry.council?.dissent === undefined ? null : <p>Dissent: {entry.council.dissent}</p>}
                <Facts facts={factsOf(item)} of={item} go={view.go} />
              </div>
            )
          : null}
      </div>
      {children.length > 0 && !nested ? <p className="fg-thread-record__outcome">{children.length === 1 ? '1 item' : `${children.length} items`} inside</p> : null}
      {nested ? <Work items={children} label={`Work under ${entry.title}`} {...view} /> : null}
    </li>
  )
}

/** The text names the place, and never the address that the record gives. */
const Out = ({ link: { href, label } }: { link: ThreadLink }) => <a className="fg-thread-record__link" href={href} title={href} rel="noopener noreferrer">Open {label}</a>

const wentWrong = ({ entry: { status } }: ThreadItem): boolean => status === 'failed' || status === 'blocked'
/** A replaced entry that can share a line. One that went wrong, or that others hang from, keeps its own. */
const folds = (item: ThreadItem | undefined): boolean => item !== undefined && item.superseded && item.children.length === 0 && !wentWrong(item)

/** Work in order. Neighbours that were all replaced share one line until the reader opens it. */
function Work({ items, label, ...view }: { items: readonly ThreadItem[], label: string } & View) {
  const runs: ThreadItem[][] = []
  for (const item of items) {
    const run = runs.at(-1)
    if (run && folds(item) && folds(run.at(-1))) run.push(item)
    else runs.push([item])
  }
  return (
    <ul role="list" aria-label={label} className="fg-thread-record__work">
      {runs.flatMap((run) => {
        // One flat list of keys, so a row that joins or leaves a run keeps its element, and with it the reader's focus.
        const rows = run.map(item => <Row key={item.key} item={item} {...view} />)
        if (run.length === 1) return rows
        // It stays open for as long as it holds a row that the reader has used, so an update never folds that row away.
        const open = run.some(({ key }) => view.unfolded.has(key))
        return [
          (
            <li key={`fold ${run[0]!.key}`} className="fg-thread-record__item" data-place={run.map(({ key }) => `fold ${key}`).join('\n')}>
              <button type="button" className="fg-thread-record__row" aria-expanded={open} onClick={() => view.fold(run.map(({ key }) => key), !open)}>
                <StateGlyph glyph="revised" word={undefined} />{' '}
                <span className="fg-thread-record__name fg-thread-record__quiet">{run.length} earlier versions</span>
                <ChevronIcon />
              </button>
            </li>
          ),
          ...open ? rows : [],
        ]
      })}
    </ul>
  )
}

/** One prompt's own details, and its work as a timeline. */
function Detail({ group: { prompt, items }, ...view }: { group: ThreadGroup } & View) {
  // Its row shows the time.
  const facts = prompt ? factsOf(prompt).filter(({ term }) => term !== 'Recorded') : []
  return (
    <>
      {prompt?.entry.detail === undefined ? null : <p className="fg-thread-record__detail">{prompt.entry.detail}</p>}
      {prompt?.link ? <p><Out link={prompt.link} /></p> : null}
      {prompt && facts.length > 0 ? <Facts facts={facts} of={prompt} go={view.go} /> : null}
      {prompt ? null : <p className="fg-thread-record__quiet">The record links this work to no prompt.</p>}
      {items.length > 0 ? <Work items={items} label="Work" {...view} /> : <p className="fg-thread-record__quiet">No work is recorded for this prompt.</p>}
    </>
  )
}

const nameOf = ({ prompt }: ThreadGroup): string => prompt?.entry.title ?? 'Unassigned work'

function PromptText({ group, after }: { group: ThreadGroup, after: string | undefined }) {
  const { prompt, all } = group
  const has = (status: string) => prompt?.entry.status === status || all.some(({ entry, superseded }) => entry.status === status && !superseded)
  const status = ['failed', 'blocked', 'running'].find(has)
  return (
    <>
      <span className="fg-thread-record__name">{nameOf(group)}</span>{' '}
      <span className="fg-thread-record__meta">
        {prompt ? <><Time at={prompt.entry.at} after={after} />{' '}</> : null}
        {prompt?.superseded ? <><span>Revised</span>{' '}</> : null}
        {prompt?.entry.refs?.forkOf === undefined ? null : <><span>Fork</span>{' '}</>}
        {status === 'running' ? <span>Running</span> : <Exception status={status} />}
      </span>
    </>
  )
}

/** The plan as numbered steps on one line. A press goes to the step's own place in the history. The step with the focus never folds away. */
function Plan({ steps, go }: { steps: readonly ThreadItem[], go: Go }) {
  const [whole, setWhole] = useState(false)
  const open = steps.findIndex(({ entry }) => entry.status !== 'done')
  const [focused, setFocused] = useState<string>()
  const folds = steps.length > shortPlan
  const around = Math.min(Math.max(0, (open === -1 ? steps.length : open) - 1), steps.length - shortPlan)
  const held = focused === undefined ? -1 : steps.findIndex(step => versionsOf(step).includes(focused))
  const start = whole || !folds ? 0 : held === -1 ? around : Math.min(Math.max(around, held - shortPlan + 1), held)
  const shown = whole ? steps : steps.slice(start, start + shortPlan)
  return (
    <div className="fg-thread-record__plan">
      <p className="fg-thread-record__progress">
        {folds && steps.length <= markedSteps ? <span className="fg-thread-record__track" aria-hidden="true">{steps.map(step => <span key={step.key} data-glyph={stateOf(step)[0]} />)}</span> : null}
        <span>{steps.filter(({ entry }) => entry.status === 'done').length} of {plural(steps.length, 'step')} done</span>
      </p>
      <ol
        role="list"
        aria-label="Plan"
        className="fg-thread-record__steps"
        onBlur={({ currentTarget, target, relatedTarget }) => {
          // A window that goes to the back leaves its focus where it was.
          if (!currentTarget.contains(relatedTarget) && document.activeElement !== target) setFocused(undefined)
        }}
      >
        {shown.map((step, index) => {
          const [glyph, word] = stateOf(step)
          const { title, detail, status } = step.entry
          return (
            <li key={step.key} data-glyph={glyph} data-place={placeOf('step', step)} onFocus={() => setFocused(step.key)}>
              <button type="button" className="fg-thread-record__step" aria-current={glyph === 'running' ? 'step' : undefined} onClick={() => go(step)}>
                <StateGlyph glyph={glyph} word={word} number={start + index + 1} />{' '}
                <span className="fg-thread-record__name">{title}</span>{' '}
                <Exception status={status} />
                {detail === undefined ? null : <span className="fg-thread-record__hint">{detail}</span>}
              </button>
            </li>
          )
        })}
      </ol>
      {folds ? <Button variant="ghost" size="sm" aria-expanded={whole} onClick={() => setWhole(!whole)}>{whole ? 'Show fewer steps' : `Show all ${steps.length} steps`}</Button> : null}
    </div>
  )
}

function SummaryList({ label, items, most = few, go }: { label: string, items: readonly ThreadItem[], most?: number, go: Go }) {
  const id = useId()
  if (items.length === 0) return null
  return (
    <div>
      <p id={id} className="fg-thread-record__label">{label}{items.length > most ? ` · ${items.length}` : ''}</p>
      <ul role="list" aria-labelledby={id}>
        {items.slice(0, most).map((item) => {
          const [glyph, word] = stateOf(item)
          return <li key={item.key} data-place={placeOf('summary', item)}><button type="button" className="fg-thread-record__jump" onClick={() => go(item)}><StateGlyph glyph={glyph} word={word} />{' '}<span>{item.entry.title}</span></button></li>
        })}
      </ul>
    </div>
  )
}

/** What the thread is doing and what it has done. It comes first, because that is why most readers open the record. */
function Summary({ overview: { goal, now, next, problems, done, steps }, fallback, level, go }: { overview: Thread['overview'], fallback: string, level: 2 | 3, go: Go }) {
  const Title = `h${level}` as const
  // The plan already shows its own steps.
  const beside = (items: readonly ThreadItem[]) => items.filter(({ entry }) => entry.kind !== 'plan-change')
  const finished = steps.length > 0 ? beside(done) : done
  return (
    <header className="fg-thread-record__summary">
      <Title className="fg-thread-record__goal">{goal?.entry.title ?? fallback}</Title>
      {goal?.entry.kind === 'goal' && goal.entry.detail !== undefined ? <p className="fg-thread-record__quiet">{goal.entry.detail}</p> : null}
      <div className="fg-thread-record__lines">
        {steps.length > 0 ? <Plan steps={steps} go={go} /> : null}
        <div className="fg-thread-record__lists">
          {/* A long plan folds, and a step that needs help must not hide in it. */}
          <SummaryList label="Needs attention" items={steps.length > shortPlan ? problems : beside(problems)} go={go} />
          {/* The plan marks the current step, so one line is enough for who works on it. */}
          <SummaryList label="Now" items={beside(now)} most={steps.some(({ entry }) => entry.status === 'running') ? 1 : few} go={go} />
          <SummaryList label="Next" items={beside(next)} go={go} />
          <SummaryList label={finished.every(({ entry }) => entry.status === 'done') ? 'Done' : 'Results'} items={finished} go={go} />
        </div>
      </div>
    </header>
  )
}

const useWide = (root: RefObject<HTMLElement | null>): boolean => {
  const [wide, setWide] = useState(false)
  useLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const measure = () => {
      // A hidden host has no width. Keep the layout until it shows again.
      const { width } = element.getBoundingClientRect()
      if (width > 0) setWide(width >= wideFrom)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [root])
  return wide
}

const freshnessText = {
  saved: 'Saved',
  streamed: 'Live',
  stale: <StatusLine tone="warning">Updates stopped. This may be out of date.</StatusLine>,
  partial: <StatusLine tone="warning">Part of this thread is missing.</StatusLine>,
}

/** Where the reader starts: the newest prompt with work under way, the newest that still stands, or what there is. */
const startOf = (groups: readonly ThreadGroup[]): string | undefined => {
  const active = groups.findLast(({ prompt, all }) => prompt && all.some(({ entry, superseded }) => entry.status === 'running' && !superseded))
  return (active ?? groups.findLast(({ prompt }) => prompt && !prompt.superseded) ?? groups.at(-1))?.key
}

function History({ record, freshness = 'saved', label, headingLevel = 2, graph, className, ...props }: ThreadRecordProps) {
  const id = useId()
  const { groups, overview } = useMemo(() => readThread(record), [record])
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const wide = useWide(root)
  const [selected, setSelected] = useState(() => startOf(groups))
  // Only the narrow layout can show several prompts, or none.
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(selected === undefined ? [] : [selected]))
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const [inside, setInside] = useState<ReadonlySet<string>>(() => new Set())
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(() => new Set())
  const [from, setFrom] = useState(() => groups[Math.max(0, groups.length - page)]?.key)
  const [move, setMove] = useState<{ key: string, to: 'entry' | 'prompt' }>()

  // A choice holds until its prompt leaves the record, so a new prompt never takes the reader's place.
  const chosen = groups.find(({ key }) => key === selected)
  const fallback = chosen ? selected : startOf(groups)
  if (fallback !== selected) {
    setSelected(fallback)
    setOpen(new Set(fallback === undefined ? [] : [fallback]))
  }
  const found = groups.findIndex(({ key }) => key === from)
  // The chosen prompt always shows, also when work under an old one is still running.
  const start = Math.max(0, Math.min(found === -1 ? groups.length - page : found, groups.findIndex(({ key }) => key === fallback)))

  // The list scrolls to the chosen row by itself. The page stays where it is.
  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!wide || !list.current || !row) return
    const frame = list.current.getBoundingClientRect()
    const box = row.getBoundingClientRect()
    if (box.top < frame.top) list.current.scrollTop -= frame.top - box.top
    else if (box.bottom > frame.bottom) list.current.scrollTop += box.bottom - frame.bottom
  }, [selected, wide])

  useEffect(() => {
    const target = move && root.current?.querySelector<HTMLElement>('[data-moved]')
    if (!target) return
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest' })
  }, [move])

  const fold = (keys: readonly string[], unfold: boolean) => setUnfolded((now) => {
    const next = new Set(now)
    for (const key of keys) {
      if (unfold) next.add(key)
      else next.delete(key)
    }
    return next
  })
  // Opens what holds the row, so that no later update folds it away.
  const reveal = (item: ThreadItem) => {
    if (!unfolded.has(item.key)) fold([item.key], true)
    const holders: string[] = []
    for (let holder = item.within; holder; holder = holder.within) holders.push(holder.key)
    if (holders.some(key => !inside.has(key))) setInside(now => new Set([...now, ...holders]))
  }
  const go = (item: ThreadItem) => {
    const at = groups.findIndex(({ key }) => key === item.group)
    if (at < start) setFrom(groups[at]!.key)
    setSelected(item.group)
    setOpen(now => wide ? new Set([item.group]) : new Set(now).add(item.group))
    if (item.entry.kind !== 'prompt') {
      reveal(item)
      setExpanded(now => new Set(now).add(item.key))
      if (!item.superseded) setInside(now => new Set(now).add(item.key))
    }
    setMove({ key: item.key, to: 'entry' })
  }
  const toggle = (item: ThreadItem) => {
    setMove(undefined)
    reveal(item)
    setExpanded((now) => {
      const next = new Set(now)
      if (!next.delete(item.key)) next.add(item.key)
      return next
    })
    // A replaced version holds no work, so it leaves the work under the current one alone.
    if (item.superseded) return
    setInside((now) => {
      const next = new Set(now)
      if (expanded.has(item.key)) for (const version of versionsOf(item)) next.delete(version)
      else next.add(item.key)
      return next
    })
  }
  const choose = (key: string) => {
    setMove(undefined)
    if (wide || !open.has(key)) setSelected(key)
    setOpen((now) => {
      if (wide) return new Set([key])
      const next = new Set(now)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }
  const showEarlier = () => {
    const key = groups[Math.max(0, start - page)]!.key
    setFrom(key)
    setMove({ key, to: 'prompt' })
  }
  const followKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (!wide || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('.fg-thread-record__prompt')]
    const at = rows.findIndex(row => row === event.target)
    if (at === -1) return
    const row = rows[{ ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: rows.length - 1 }[event.key] ?? -1]
    if (!row) return
    event.preventDefault()
    row.focus()
    row.click()
  }

  const Heading = headingLevel === 2 ? 'h3' : 'h4'
  const view: View = { go, expanded, inside, toggle, reveal, unfolded, fold, moved: move?.to === 'entry' ? move.key : undefined }

  const prompts = (
    <div ref={list} className="fg-thread-record__prompts fg-scroll-slim">
      {start > 0 ? <Button variant="ghost" size="sm" onClick={showEarlier}>Show {Math.min(page, start)} earlier of {start.toLocaleString('en-US')}</Button> : null}
      <ol role="list" aria-label="Prompts" onKeyDown={followKeys}>
        {groups.slice(start).map((group, index, shown) => {
          const { key, prompt } = group
          const isOpen = open.has(key)
          const text = <PromptText group={group} after={shown[index - 1]?.prompt?.entry.at} />
          const panel = `${id}-${start + index}`
          // In the wide layout a link to a prompt goes to its heading, beside the list.
          const moved = move?.key === key && (move.to === 'prompt' || !wide) ? '' : undefined
          return (
            <li key={key} className="fg-thread-record__stop" data-fork={prompt?.entry.refs?.forkOf === undefined ? undefined : ''} data-status={prompt?.superseded ? 'revised' : undefined} data-current={(wide ? key === selected : isOpen) ? '' : undefined}>
              {/* Its place is the button, because a narrow layout has the work in the same item. */}
              {wide
                ? <button type="button" className="fg-thread-record__prompt" data-place={`prompt ${key}`} aria-current={key === selected || undefined} tabIndex={key === selected ? 0 : -1} data-moved={moved} onClick={() => choose(key)}>{text}</button>
                : (
                    <>
                      <Heading className="fg-thread-record__heading"><button type="button" className="fg-thread-record__prompt" data-place={`prompt ${key}`} aria-expanded={isOpen} aria-controls={isOpen ? panel : undefined} data-moved={moved} onClick={() => choose(key)}>{text}</button></Heading>
                      {isOpen ? <div id={panel} className="fg-thread-record__panel"><Detail group={group} {...view} /></div> : null}
                    </>
                  )}
            </li>
          )
        })}
      </ol>
    </div>
  )

  return (
    <section data-slot="thread-record" aria-label={label} className={cx('fg-thread-record', className)} {...props}>
      <KeepPlace version={record} root={root} pane={wide ? list : undefined}>
        <div ref={root} className="fg-thread-record__frame" data-wide={wide ? '' : undefined}>
          <Summary overview={overview} fallback={label ?? ''} level={headingLevel} go={go} />
          <div className="fg-thread-record__source">
            <div role="status">{freshnessText[freshness]}</div>
            <Time at={record.updatedAt} full />
            {overview.earlierGoals.length > 0
              ? (
                  <details className="fg-thread-record__goals">
                    <summary>{plural(overview.earlierGoals.length, 'earlier goal')}</summary>
                    <ol role="list">{overview.earlierGoals.map(({ key, entry }) => <li key={key}>{entry.title} <span className="fg-thread-record__quiet">{entry.detail === undefined ? null : `${entry.detail} · `}<Time at={entry.at} /></span></li>)}</ol>
                  </details>
                )
              : null}
          </div>
          {graph === undefined || graph === null ? null : <div className="fg-thread-record__graph">{graph}</div>}
          {groups.length === 0 ? <p className="fg-thread-record__quiet">Nothing is recorded yet.</p> : null}
          {wide && chosen
            ? (
                <div className="fg-thread-record__body">
                  {prompts}
                  <article className="fg-thread-record__chosen" aria-labelledby={`${id}-chosen`}>
                    {/* The marked row beside it shows the name. */}
                    <Heading id={`${id}-chosen`} className="fg-sr-only" tabIndex={-1} data-moved={move?.key === chosen.key && move.to === 'entry' ? '' : undefined}>{nameOf(chosen)}</Heading>
                    <Detail group={chosen} {...view} />
                  </article>
                </div>
              )
            : prompts}
        </div>
      </KeepPlace>
    </section>
  )
}

/** What a thread is doing, what it has done, and the prompts, decisions, and reviews that led there. It only reads. */
export function ThreadRecord({ label = 'Thread record', ...props }: ThreadRecordProps) {
  // Another thread starts afresh. An update of the same one keeps what the reader opened.
  return <History key={JSON.stringify([props.record.environmentId, props.record.threadId])} label={label} {...props} />
}
