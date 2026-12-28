export interface SiteProject {
  id: string
  label: string
  href: string
  repository: string
}

const site = <Id extends string>(id: Id, label: string, name: string = id) =>
  ({ id, label, href: `https://filipgutica.github.io/${name}/`, repository: `https://github.com/filipgutica/${name}` })

/** The family's sites, in menu order: the first paint and a list that does not load show it. A test keeps it equal to `projects.json`. */
export const SITE_PROJECTS = [
  site('annoterm', 'annoterm'),
  site('wtree', 'wtree'),
  site('devps', 'devps'),
  site('pluginbench', 'PluginBench'),
  site('workbench', 'Workbench', 't3code'),
  site('filip-stack', 'Filip Stack'),
  site('ui', 'UI'),
  site('react-ui', 'React UI'),
  site('design-system', 'Design system'),
] as const satisfies readonly SiteProject[]

export type SiteProjectId = typeof SITE_PROJECTS[number]['id']

/** The shared list. This package's docs publish `projects.json` there, so a site that joins needs no release of the others. */
export const SITE_PROJECTS_URL = 'https://filipgutica.github.io/react-ui/projects.json'

const MAX_PROJECTS = 20
const TIMEOUT = 3000

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''
// The list comes from the network, so a link may not be a javascript: URL.
const isHttps = (value: unknown): value is string => {
  try {
    return typeof value === 'string' && new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

const parse = (value: unknown): SiteProject[] | undefined => {
  if (!Array.isArray(value)) return undefined
  const projects = new Map<string, SiteProject>()
  for (const entry of value as unknown[]) {
    if (typeof entry !== 'object' || entry === null || projects.size === MAX_PROJECTS) continue
    const { id, label, href, repository } = entry as Record<string, unknown>
    if (isText(id) && isText(label) && isHttps(href) && isHttps(repository) && !projects.has(id)) projects.set(id, { id, label, href, repository })
  }
  return projects.size > 0 ? [...projects.values()] : undefined
}

const load = async (url: string): Promise<SiteProject[] | undefined> => {
  try {
    const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(TIMEOUT) })
    return response.ok ? parse(await response.json()) : undefined
  } catch {
    // Offline, blocked, too slow, or not JSON. The built-in list stays.
    return undefined
  }
}

const requests = new Map<string, Promise<SiteProject[] | undefined>>()

/** Loads the shared list once for each page. Resolves to undefined when the built-in list should stay. */
export const loadSiteProjects = (url: string): Promise<SiteProject[] | undefined> => {
  const request = requests.get(url) ?? load(url)
  requests.set(url, request)
  return request
}

/** The shared list can be older than this package. A site that it lacks keeps its built-in entry, after the same neighbour. */
export const withCurrentProject = (projects: readonly SiteProject[], id: string): readonly SiteProject[] => {
  const index = SITE_PROJECTS.findIndex(project => project.id === id)
  const own = SITE_PROJECTS[index]
  if (!own || projects.some(project => project.id === id)) return projects
  const neighbour = projects.findLastIndex(project => SITE_PROJECTS.slice(0, index).some(before => before.id === project.id))
  return projects.toSpliced(neighbour + 1, 0, own)
}
