export type ThreadRecordKind = 'goal' | 'prompt' | 'plan-change' | 'agent' | 'handoff' | 'decision' | 'review-round' | 'council' | 'delivery' | 'note' | 'result'
export type ThreadRecordStatus = 'queued' | 'running' | 'blocked' | 'done' | 'failed' | 'cancelled'

export interface ThreadRecordRefs {
  /** The prompt that the entry belongs to: that prompt's own `refs.messageId`, or its `id`. */
  messageId?: string | undefined
  runId?: string | undefined
  planId?: string | undefined
  /** On an agent, its own name for others to refer to. On any other entry, the agent that did it. */
  subagentId?: string | undefined
  /** The `subagentId` of the agent that started this work. The entry sits under it. */
  parentId?: string | undefined
  /** The `id` of the entry that this one branched from. */
  forkOf?: string | undefined
  /** An `http`, `https`, or `t3-thread` address without credentials, a query, or a fragment. */
  url?: string | undefined
}

export interface ThreadRecordFinding {
  title: string
  severity?: 'blocker' | 'should' | 'nit' | undefined
  outcome?: 'accepted' | 'rejected' | 'duplicate' | 'unrelated' | 'regression' | undefined
  resolution?: string | undefined
}

export interface ThreadRecordReview {
  round: number
  verdict: string
  findings: readonly ThreadRecordFinding[]
}

export interface ThreadRecordCouncil {
  votes: readonly { voter: string, choice: string, reason?: string | undefined }[]
  dissent?: string | undefined
  decision?: string | undefined
}

export interface ThreadRecordAgent {
  role?: string | undefined
  model?: string | undefined
  startedAt?: string | undefined
  endedAt?: string | undefined
  tokens?: number | undefined
}

export interface ThreadRecordEntry {
  id: string
  kind: ThreadRecordKind
  /** An ISO 8601 time in UTC. */
  at: string
  title: string
  detail?: string | undefined
  status?: ThreadRecordStatus | undefined
  /** The `id` of an earlier entry of the same kind that this one replaces. */
  supersedes?: string | undefined
  refs?: ThreadRecordRefs | undefined
  agent?: ThreadRecordAgent | undefined
  review?: ThreadRecordReview | undefined
  council?: ThreadRecordCouncil | undefined
}

/** A thread record, version 1, as the `thread-record` skill writes it. Entries are in the order that they were added. */
export interface ThreadRecordData {
  schema: 1
  environmentId: string
  threadId: string
  revision: number
  updatedAt: string
  entries: readonly ThreadRecordEntry[]
}

export interface ThreadLink { href: string, label: string }

/** An entry with its text made safe to show, and the entries that it names. */
export interface ThreadItem {
  /** Unique in the record, and the same after an update. */
  key: string
  /** Its place in the record. */
  index: number
  /** The place of its first version. */
  first: number
  entry: ThreadRecordEntry
  /** The key of its group. A goal has none. */
  group: string
  children: ThreadItem[]
  /** The entry that it sits under. */
  within?: ThreadItem | undefined
  superseded: boolean
  revises?: ThreadItem | undefined
  revisedBy: ThreadItem[]
  forkOf?: ThreadItem | undefined
  forks: ThreadItem[]
  /** The agent that did this work, when the entry is not that agent. */
  agent?: ThreadItem | undefined
  /** The agent that started this work, when the entry could not sit under it. */
  parent?: ThreadItem | undefined
  /** The names that the entry gives but the record does not have. */
  unknown: { prompt?: string | undefined, agent?: string | undefined, parent?: string | undefined, revises?: string | undefined, forkOf?: string | undefined }
  link: ThreadLink | null
  linkRefused: boolean
}

/** A prompt and its work. The last group has no prompt when some work names none that the record has. */
export interface ThreadGroup { key: string, prompt?: ThreadItem | undefined, items: ThreadItem[], all: ThreadItem[] }

export interface Thread {
  groups: ThreadGroup[]
  overview: {
    /** The newest goal that no other replaced. Without one, the newest such prompt. */
    goal?: ThreadItem | undefined
    /** Every other goal, newest first. Goals are here and in no group, because they are about the whole thread. */
    earlierGoals: ThreadItem[]
    now: ThreadItem[]
    next: ThreadItem[]
    problems: ThreadItem[]
    /** Newest first. Results that nothing replaced and finished evidence, or any finished work while there are none. A result can have no status. */
    done: ThreadItem[]
    /** The plan's steps that have a status and were not cancelled. A revised step keeps the place of its first version. */
    steps: ThreadItem[]
  }
}

// The joiners and the variation marks stay, because emoji and several scripts need them.
const unsafe = /(?!\u200C|\u200D|[\uFE00-\uFE0F])[\p{Cc}\p{Cs}\p{Bidi_Control}\p{Default_Ignorable_Code_Point}\uFFF9-\uFFFB]/gu

/** Puts a visible mark in place of each character that is invisible or changes the order of text. React escapes the rest. */
export const cleanText = (value: string): string => value.replaceAll(/[\t\n\v\f\r\u0085\u2028\u2029]+/g, ' ').replaceAll(unsafe, '\uFFFD')

const clean = (value: unknown): unknown => {
  if (typeof value === 'string') return cleanText(value)
  if (Array.isArray(value)) return value.map(clean)
  if (typeof value === 'object' && value !== null) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clean(item)]))
  return value
}

const address = /^(?:https?:\/\/[^/?#@\\\s]+(?:\/[^?#\\\s]*)?|t3-thread:\/\/v2\/[\w.:-]+\/[\w.:%+-]+)$/
const thread = /^t3-thread:\/\/v2\/[\w.:-]+\/[\w.:+-]+$/

/**
 * The address to link to and the place that it opens, or null. The raw text is checked first, because `URL` drops tabs and
 * line breaks. The place comes from the parsed address, so a lookalike name shows as punycode.
 */
export const safeLink = (value: unknown): ThreadLink | null => {
  if (typeof value !== 'string' || value.length > 2048 || !address.test(value)) return null
  try {
    const { protocol, href, host, username, password, search, hash } = new URL(value)
    const decoded = decodeURIComponent(value)
    if (username || password || search || hash || cleanText(decoded) !== decoded) return null
    if (protocol === 'https:' || protocol === 'http:') return { href, label: host }
    return thread.test(decoded) && href === value ? { href, label: 'T3 thread' } : null
  } catch {
    return null
  }
}

/** Entries below this level sit beside their parent and name it, so a long chain neither runs off the side nor hides work. */
const deepest = 5

/** Puts each item under the agent that started it. Every item gets one place, also when the parents form a loop. */
const nest = (items: readonly ThreadItem[], parentOf: ReadonlyMap<ThreadItem, ThreadItem>): ThreadItem[] => {
  const childrenOf = new Map<ThreadItem, ThreadItem[]>()
  for (const [child, parent] of parentOf) {
    const siblings = childrenOf.get(parent)
    if (siblings) siblings.push(child)
    else childrenOf.set(parent, [child])
  }
  const roots: ThreadItem[] = []
  const placed = new Set<ThreadItem>()
  const place = (root: ThreadItem) => {
    if (placed.has(root)) return
    placed.add(root)
    roots.push(root)
    const queue = [{ item: root, level: 0, siblings: roots }]
    for (const { item, level, siblings } of queue) {
      for (const child of childrenOf.get(item) ?? []) {
        if (placed.has(child)) continue
        placed.add(child)
        const fits = level < deepest
        child.within = fits ? item : item.within
        if (!fits) child.parent = item
        const list = fits ? item.children : siblings
        list.push(child)
        queue.push({ item: child, level: fits ? level + 1 : level, siblings: list })
      }
    }
  }
  for (const item of items) if (!parentOf.has(item)) place(item)
  // Only loops are left. The first entry of each becomes a root, and names its parent.
  for (const item of items) {
    if (!placed.has(item) && parentOf.get(item) !== item) item.parent = parentOf.get(item)
    place(item)
  }
  return roots
}

/** Agents by the name that other entries use. An agent that was replaced gives its name to the later one. */
const agentsOf = (items: readonly ThreadItem[], raw: ReadonlyMap<ThreadItem, ThreadRecordEntry>): Map<string, ThreadItem> =>
  new Map(items.filter(({ entry, superseded }) => entry.kind === 'agent' && !superseded).map(item => [raw.get(item)!.refs?.subagentId ?? raw.get(item)!.id, item]))

/** Its own key, and then those of the versions before it, newest first. */
export const versionsOf = (item: ThreadItem): string[] => {
  const keys: string[] = []
  for (let version: ThreadItem | undefined = item; version; version = version.revises) keys.push(version.key)
  return keys
}

/** Reads a record into prompts with their work. References that lead nowhere stay empty: nothing here guesses one. */
export const readThread = ({ entries }: ThreadRecordData): Thread => {
  // References are compared as they were written. Only the text to show is cleaned.
  const raw = new Map<ThreadItem, ThreadRecordEntry>()
  const byId = new Map<string, ThreadItem>()
  const items = entries.map((entry, index): ThreadItem => {
    const link = safeLink(entry.refs?.url)
    const repeated = byId.has(entry.id)
    // The first character keeps an id apart from a place in the record, and from the group without a prompt.
    const key = repeated ? `#${index}` : `=${entry.id}`
    const item: ThreadItem = {
      key, index, first: index, entry: clean(entry) as ThreadRecordEntry, group: '', children: [], superseded: false, revisedBy: [], forks: [], unknown: {}, link, linkRefused: entry.refs?.url !== undefined && !link,
    }
    raw.set(item, entry)
    if (!repeated) byId.set(entry.id, item)
    return item
  })

  for (const item of items) {
    const { supersedes, refs } = raw.get(item)!
    const revises = supersedes === undefined ? undefined : byId.get(supersedes)
    // Only an earlier entry can be replaced, so a chain of revisions always ends.
    if (revises && revises.index < item.index) {
      item.revises = revises
      item.first = revises.first
      revises.superseded = true
      revises.revisedBy.push(item)
    } else item.unknown.revises = item.entry.supersedes
    const forkOf = refs?.forkOf === undefined ? undefined : byId.get(refs.forkOf)
    if (forkOf && forkOf !== item) {
      item.forkOf = forkOf
      forkOf.forks.push(item)
    } else item.unknown.forkOf = item.entry.refs?.forkOf
  }

  const time = (item: ThreadItem) => Date.parse(item.entry.at) || 0
  const prompts = items.filter(({ entry }) => entry.kind === 'prompt').sort((a, b) => time(a) - time(b))
  const groups = prompts.map((prompt): ThreadGroup => ({ key: prompt.key, prompt, items: [], all: [] }))
  const unassigned: ThreadGroup = { key: 'unassigned', items: [], all: [] }
  const byMessage = new Map(groups.map(group => [raw.get(group.prompt!)!.refs?.messageId ?? raw.get(group.prompt!)!.id, group]))
  for (const group of groups) group.prompt!.group = group.key
  for (const item of items) {
    if (item.entry.kind === 'prompt' || item.entry.kind === 'goal') continue
    const messageId = raw.get(item)!.refs?.messageId
    const group = (messageId === undefined ? undefined : byMessage.get(messageId)) ?? unassigned
    if (group === unassigned) item.unknown.prompt = item.entry.refs?.messageId
    item.group = group.key
    group.all.push(item)
  }
  if (unassigned.all.length > 0) groups.push(unassigned)

  const everywhere = agentsOf(items, raw)
  for (const group of groups) {
    const here = agentsOf(group.all, raw)
    const parents = new Map<ThreadItem, ThreadItem>()
    for (const item of group.all) {
      const { parentId, subagentId } = raw.get(item)!.refs ?? {}
      if (item.entry.kind !== 'agent' && subagentId !== undefined) {
        item.agent = here.get(subagentId) ?? everywhere.get(subagentId)
        if (!item.agent) item.unknown.agent = item.entry.refs?.subagentId
      }
      if (parentId === undefined) continue
      const parent = here.get(parentId)
      if (parent) parents.set(item, parent)
      else item.parent = everywhere.get(parentId)
      if (!parent && !item.parent) item.unknown.parent = item.entry.refs?.parentId
    }
    group.items = nest(group.all, parents)
  }

  const goals = items.filter(({ entry }) => entry.kind === 'goal').reverse()
  const goal = goals.find(({ superseded }) => !superseded)
  const current = items.filter(({ superseded, entry }) => !superseded && entry.kind !== 'goal')
  const having = (...statuses: ThreadRecordStatus[]) => current.filter(({ entry }) => entry.status && statuses.includes(entry.status))
  const finished = having('done').reverse()
  const outcomes = current.filter(({ entry: { kind, status } }) => (kind === 'result' && status === undefined) || ((kind === 'result' || kind === 'delivery') && status === 'done')).reverse()
  return {
    groups,
    overview: {
      goal: goal ?? prompts.findLast(({ superseded }) => !superseded),
      earlierGoals: goals.filter(item => item !== goal),
      now: having('running'), next: having('queued'), problems: having('blocked', 'failed'), done: outcomes.length > 0 ? outcomes : finished,
      steps: current.filter(({ entry }) => entry.kind === 'plan-change' && entry.status && entry.status !== 'cancelled').sort((a, b) => a.first - b.first),
    },
  }
}
