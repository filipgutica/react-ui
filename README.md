# @filipgutica/react-ui

Accessible React 19 components on the [Filip Gutica design system](https://github.com/filipgutica/design-system). Their structure comes from [shadcn/ui](https://ui.shadcn.com) and [Base UI](https://base-ui.com). It is the React counterpart of the Vue library [@filipgutica/ui](https://github.com/filipgutica/ui).

You need no Tailwind and no build step for the styles. The package styles only its own elements.

## Install

```sh
pnpm add @filipgutica/react-ui
```

Import the two stylesheets once, in your app's entry file:

```tsx
import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
```

```tsx
import { QuickEntry, TaskList, TaskRow } from '@filipgutica/react-ui'

<QuickEntry label="New task" onAdd={addTask} />
<TaskList label="Today">
  <TaskRow title="Buy milk" meta="6:00 PM" checked={done} onCheckedChange={setDone} onEdit={edit} />
</TaskList>
```

The [docs site](https://filipgutica.github.io/react-ui/) shows each component live, with its props, code to copy, and a sandbox. The [API](docs/API.md) has the same props in one file, and the longer rules.

## Styles

| File | What it holds |
| --- | --- |
| `tokens.css` | The design system's custom properties and colour scheme, and no other rules. Skip it when your app already loads `@filipgutica/design-system/tokens.css`. |
| `styles.css` | Rules for the package's own `fg-` classes, in `@layer components`. |
| `charts.css` | The same for the [charts](#charts). Import it after `styles.css`, and only when you use them. |
| `site.css` | The same for the parts in `@filipgutica/react-ui/site`, and the [page classes](docs/API.md#page-classes). The element defaults of `fg-site-docs` are in `@layer base`. Import it after `styles.css`, and only when you use them. |

- **Your own CSS wins.** Any rule outside a layer, and any Tailwind utility, overrides a component. So keep your element rules, such as `button {}` or `input {}`, in `@layer base`, or they restyle the components too.
- **Dark mode** follows the system. Set `data-theme="dark"` or `data-theme="light"` on `<html>`, or on part of a page, to choose. That part needs its own background.
- **Themes and fonts.** Install `@filipgutica/design-system` and import `@filipgutica/design-system/themes/<name>.css` after `tokens.css`, or `@filipgutica/design-system/fonts.css` for Inter and JetBrains Mono.
- **VS Code themes.** `@filipgutica/react-ui/theme` [applies a VS Code color theme](docs/API.md#vs-code-themes) to a page. It also needs `@filipgutica/design-system`.
- **Scrollbars.** The parts that scroll, such as `Table`, `DataTable`, `CodeBlock`, and the `SiteNav` column, have a slim scrollbar in the theme's colours. Put the class `fg-scroll-slim` on an element of your own to match, or on `<html>` for the page. It only paints. No other element changes.
- **Motion.** The selected tab and the segmented thumb glide to a new choice. Nothing glides on load, for a restored choice, or when the theme changes, and reduced motion moves them at once.
- **Strict CSP.** Nothing writes a `<style>` element, so `style-src 'self'` works for components that the browser renders. `Progress`, `Slider`, `Switch`, and a `DataTable` column with a `width` write `style` attributes when a server renders them. That policy drops those, and hydration does not restore them, so render these on the client.
- **Browsers.** Safari 16.4 and later, and current Chrome, Edge, and Firefox.

## Charts

`@filipgutica/react-ui/charts` has `LineChart`, `StackedBarChart`, `FlowDiagram`, and `Gauge`. They use [D3](https://d3js.org) for scales and shapes. It comes with the package, and an app without charts does not ship it.

```tsx
import '@filipgutica/react-ui/charts.css'
import { LineChart } from '@filipgutica/react-ui/charts'
```

The [API](docs/API.md#charts) has their props, and how they show a gap and read aloud.

## Project sites

`@filipgutica/react-ui/site` has the shell that Filip Gutica's project sites share: the header with its project menu, the navigation column with Find and the open page's sections, terminal captures, the appearance picker, prose, and the [page classes](docs/API.md#page-classes) for a page's own layout. A server can render all of it: a page without JavaScript shows its whole content and no dead control. The [example page](https://filipgutica.github.io/react-ui/project-site.html) has them together.

```tsx
import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
import '@filipgutica/react-ui/site.css'
import { SiteHeader } from '@filipgutica/react-ui/site'

<SiteHeader project="react-ui" links={[{ label: 'GitHub', href: 'https://github.com/filipgutica/react-ui' }]} />
```

The project menu loads the [shared list](https://filipgutica.github.io/react-ui/projects.json), which this repository's docs publish. To change it, edit `src/site/projects.json` and `SITE_PROJECTS` together. A test compares them. A strict policy needs `connect-src https://filipgutica.github.io`. Without it the menu keeps the list that this package holds.

## Moving from @filipgutica/ui

This package replaces `@filipgutica/ui`, the retired Vue library. Two parts of its `SiteNav` are not here: `headerMenu`, which keeps every row in place on a phone without JavaScript, and `window.findScope`, which lets Find filter the page too.

Some parts have other names here. `UiSurface`'s `as` is `asChild` on `Surface`. `UiDrawer` is `SheetContent` with `side="left"`. `UiRowActions` is part of `ActionTaskRow`, so its swipes work only on a task row. The class `fg-site-nav` is `fg-site-links`, and the capture's `caption` slot and the command list's `command` slot are `renderCaption` and `renderCommand`.

## Moving from 1.x to 2

| In 1.x | In 2 |
| --- | --- |
| `StatTiles`, `StatTile` | `StatCards`, `StatCard` |
| `trend={<Sparkline values={…} label="…" labels={…} formatValue={…} />}` | `sparkline={{ values: …, label: '…', labels: …, formatValue: … }}` |
| `Sparkline` shows its `label` unless `hideLabel` is set | `label` only names it for a screen reader, and `hideLabel` is gone. Put any visible text beside it. |
| `<Sparkline labels={…} formatValue={…} />` on its own | `Sparkline` only draws. Use a `StatCard` for the value and date under a pointer. |
| `.fg-stat-tile`, `.fg-stat-tiles` | `.fg-stat-card`, `.fg-stat-cards` |

## Moving from @filipgutica/ui-react

This package replaces `@filipgutica/ui-react` too. Import from `@filipgutica/react-ui` in place of `@filipgutica/ui-react/components/<name>`, and the charts from `@filipgutica/react-ui/charts`.

| In `ui-react` | Here |
| --- | --- |
| `SectionHeader`, `StatusLine`, `Badge` | The same names and props |
| `Sparkline` | `Sparkline`, without its visible label |
| `LineChart`, `StackedBarChart` | The same props, from `/charts` with `charts.css` |
| `AppShell` | `AppHeader`, and your own `<main id="main">` with its layout |
| `StatGrid`, `StatTile` | `StatCards`, and `StatCard` with the values in `sparkline` |
| `Table` and its parts | `Table` around native `<thead>`, `<tr>`, and `<td>` |
| `SegmentedControl` | `SegmentedControl` with `items` |
| `Select` and its parts | `Select` around native `<option>`s |
| `DropdownMenu` and its parts | `OverflowMenu` with `items` |

Class names differ too, so check your own rules against them. For example, `.ui-stat` is `.fg-stat-card` and `.ui-chart-plot` is `.fg-chart__plot`.

## Develop

```sh
pnpm install
pnpm build
pnpm docs:dev
```

Run `pnpm build` again after you change `src`, because the docs site and the browser tests use the built package. `pnpm verify` is the gate that CI runs. On a machine without WebKit's system libraries, run `pnpm test:e2e --project chromium --project chromium-phone` and let CI run WebKit.

Merging to `main` publishes to npm through [trusted publishing](https://docs.npmjs.com/trusted-publishers). The commit type sets the version: `fix` is a patch, `feat` is a minor, and a breaking change is a major. If a release fails, run the Release workflow again from the Actions tab. semantic-release tags before it publishes, so first check for a tag without a package: when `v<version>` exists and `npm view @filipgutica/react-ui@<version>` finds nothing, delete the tag with `git push origin :refs/tags/v<version>`. Never delete the tag of a version that npm has.

## Licence

MIT. Parts of the source come from shadcn/ui under [its MIT licence](THIRD_PARTY_NOTICES.md).
