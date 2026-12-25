import type { ComponentType } from 'react'

const components = import.meta.glob<ComponentType>('./examples/*.tsx', { eager: true, import: 'default' })
const sources = import.meta.glob<string>('./examples/*.tsx', { eager: true, query: '?raw', import: 'default' })

/** The longer examples, by file name. The browser tests draw the same files. */
export const examples: Readonly<Record<string, { Component: ComponentType, source: string }>> = Object.fromEntries(
  Object.entries(components).map(([path, Component]) => [path.replace(/^.*\/|\.tsx$/g, ''), { Component, source: sources[path]!.trim() }]),
)

/** The examples with a page of their own. The others are on a component's page. */
export const examplePages = [
  { slug: 'tasks', title: 'Task list', summary: 'Add, tick, edit, and undo. Each row has separate targets for the check, the task, and its menu.', terms: 'todo reminders checklist example mobile' },
  { slug: 'task-actions', title: 'Task actions', summary: 'On a touch screen, swipe left for Archive or fully right to complete. The menu, a long press, and a right click offer the same actions.', terms: 'swipe gesture example mobile' },
] as const
