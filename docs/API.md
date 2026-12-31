# API

Every component is a named export of `@filipgutica/react-ui`, of `@filipgutica/react-ui/charts` for [charts](#charts), or of `@filipgutica/react-ui/site` for [project sites](#project-sites). Importing JavaScript never loads CSS, and no component writes a `<style>` element, so they work under `style-src 'self'`.

- Each component outside `/charts` passes `className`, `style`, `ref`, `data-*`, `aria-*`, and its element's other native props to the element it draws. `SearchField`, `Checkbox`, `Switch`, and `RadioCard` draw a wrapper: it takes `className` and `style`, and the control takes the rest. `Table` does the same with the box that scrolls. `DataTable` passes them all to the box around its table.
- `sm`, `md` (the default), and `lg` are the control sizes. At 800px and below every size has a 44px target. A small filled button still draws 32px inside it.
- State props are controlled or uncontrolled, as in React: `value` with `onValueChange`, `checked` with `onCheckedChange`, `open` with `onOpenChange`, or a `default*` prop.

## Tasks

| Component | Props |
| --- | --- |
| `TaskList` | `label` names the `<ul>`. |
| `TaskRow` | `title`, `checked`, `defaultChecked`, `onCheckedChange(checked)`, `onEdit()`, `editLabel = 'Edit'`, `meta`, `actions`, `note`, `disabled` |
| `ActionTaskRow` | `TaskRow`'s props without `actions`, and `items`, `onAction(id)`, `menuLabel`, `swipeActions`, `swipeRightAction` |
| `QuickEntry` | `label`, `onAdd(text)`, `value`, `defaultValue`, `onValueChange(text)`, `placeholder`, `addLabel = 'Add'`, `busy`, `inputRef`, `inputProps`, `children` |
| `ChipGroup<T>` | `label`, `items: { value, label, detail?, dateTime?, disabled? }[]`, `value`, `defaultValue`, `onValueChange(value)`, `disabled` |
| `StatCards` | A grid for stat cards: two to a row on phones. Sparklines in it with the same `labels` read the same period together. |
| `StatCard` | `label`, `value`, `unit`, `change`, `context`, `sparkline: { values, label, kind?, labels?, formatValue? }`, `icon`, `current`, and one of `href`, `onClick`, or `asChild` |
| `UndoBar` | `open`, `onOpenChange(open)`, `message`, `onUndo()`, `undoLabel = 'Undo'`, `duration = 10000` |
| `SearchField` | `label`, `value`, `defaultValue`, `onValueChange(text)`, `size`, `invalid`, `shortcut`, and native input props. `shortcut` shows a key and names it for a screen reader. Your page handles the key. |

### TaskRow

A row is an `<li>`, so put it in a `TaskList`. It holds sibling targets that never overlap, each at least 44px on a phone:

1. A round check, named by `title`.
2. An edit button, named "Edit", the title, and the `meta` text. Without `onEdit` the title is plain text.
3. `actions`, such as one `OverflowMenu`.

`meta` holds text or badges only, because it is inside the edit button. `note` is a line under the row, such as "Not saved" with a Retry button. `disabled` dims the check and the title, and leaves `actions` and `note` as they are.

### ActionTaskRow

A `TaskRow` with a menu of actions, and optional swipes on a touch screen. `items` takes the same objects as `OverflowMenu`. Every way in calls `onAction(id)`:

| Way in | What happens |
| --- | --- |
| The menu button | Always there, and works with a keyboard and a screen reader. |
| A long press, a right click, Shift+F10, or the Menu key | Opens the same menu. Selected text and editable fields keep the browser's own menu. |
| Swipe left | Reveals the `swipeActions` as buttons, two at most. The reader taps one. The swipe itself runs nothing. |
| A full swipe right | Runs `swipeRightAction` once, on release past 35% of the row or 120px, whichever is less. Pulling back first cancels it. |

```tsx
<ActionTaskRow
  title="Buy milk"
  checked={done}
  onCheckedChange={setDone}
  onEdit={edit}
  items={[
    { id: 'edit', label: 'Edit' },
    { id: 'toggle', label: done ? 'Reopen' : 'Complete' },
    { id: 'archive', label: 'Archive' },
  ]}
  swipeActions={['archive']}
  swipeRightAction="toggle"
  onAction={run}
/>
```

- Give `swipeRightAction` only an action that the reader can undo, such as Complete or Reopen, and show an `UndoBar`. The row refuses an item with `tone: 'danger'`, but it cannot tell what any other id does.
- A disabled or unknown id does not swipe. Without `swipeActions` and `swipeRightAction` the row never swipes.
- A swipe that starts within 24px of the screen's edge, or that is mostly vertical, does nothing. The browser keeps its back gesture and its scrolling.
- A second finger anywhere on the page cancels the swipe or the long press.
- One row stays open at a time. A tap elsewhere, a scroll, or Escape closes it.
- After a menu item or a revealed button, focus is on the menu button before `onAction` runs, so a dialog you open returns focus there.
- `disabled` turns off the menu and the swipes. `note` stays still and keeps its own right click.

### QuickEntry

- Enter and Add clear the field first, then call `onAdd` with the trimmed text. Empty text does nothing.
- The field is never disabled or unmounted, and focus stays in it, so the phone keyboard stays open. Pressing a button in `children`, such as a `ChipGroup`, also leaves focus in the field.
- `busy` shows a spinner on Add. It does not block: the reader can add the next item while one saves.
- Enter that commits an input-method composition does not add.
- When a save fails, keep the item as a `TaskRow` with a `note`. Never write the failed text over a newer draft.
- When you control `value`, `onValueChange('')` runs before `onAdd`.
- `inputProps` passes native props, such as `maxLength`, to the field.

### ChipGroup

A row of `aria-pressed` buttons with one selected, or none when `value` is `null`. Pressing a chip selects it. Pressing the selected chip changes nothing. `detail` is a second visible line, such as the exact time of a due preset, and `dateTime` puts it in a `<time>`.

For due presets, make "No date" the first item. It is the reset: select it at the start and after each add. The component computes no dates.

### StatCard

`href` draws a link and `current` sets `aria-current="page"`. `onClick` draws a button and `current` sets `aria-pressed`. `asChild` draws your router's link: `<StatCard asChild label="Today" value={3}><Link to="/today" /></StatCard>`. With none of them the card is static.

`change` takes a [`Change`](#components) with the percentage change from the prior period, such as "29%", and `context` says what it is against, such as "vs prior 7d". Keep `context` to one short line: the two fit side by side in a card 170px wide. Longer detail belongs in the panel or table that the card opens. When the prior value is zero there is no percentage, so give the plain difference, such as "6".

`sparkline` draws the figure by period at the foot of the card, as a [`Sparkline`](#sparkline):

- `values`, `label`, and `kind` go to the drawing. When every value is `null` the card has none. `label` does not show, so name the period in `context` or above the cards.
- `labels` has one short date for each value, such as "Mar 6". With it, the value and date nearest to the pointer show beside the trend, and a finger can press or drag along it. A gap says "No data". Escape, leaving, or a press elsewhere hides them. Without `labels` the card shows no values.
- `formatValue` writes that value, such as "$403". The default is the charts' own. It is a function, so a React server component cannot pass it.
- Cards in one `StatCards` with the same `labels` read together: Mar 6 on one card shows Mar 6 on all of them.
- The readout is for a pointer only. A card can be a link or a button, so the trend takes no focus, and a screen reader does not hear the readout. Always put a chart or a table with the same values on the page.

```tsx
<StatCards>
  <StatCard label="Spend" value="$2.7k" change={<Change direction="up">17%</Change>} context="vs prior 7d"
    sparkline={{ label: 'Daily, 5 to 7 March', labels: ['Mar 5', 'Mar 6', 'Mar 7'], values: [380, 403, null], formatValue: value => `$${value}` }} />
</StatCards>
```

### UndoBar

Keep it mounted and set `open`. It announces `message`, calls `onOpenChange(false)` after `duration` milliseconds, and pauses while the pointer or focus is on it or the page is hidden. A new `message` restarts the time. Undo calls `onUndo`, then `onOpenChange(false)`, and the button leaves the page, so move focus in `onUndo` when the reader needs it, such as to the restored row.

## Actions and fields

| Component | Props |
| --- | --- |
| `Button` | `variant = 'primary'`: `primary`, `secondary`, `ghost`, `danger`, `text`. `size`, `loading`, `iconOnly`, `asChild`. While `loading` it ignores presses and keeps focus. With `asChild`, put `onClick` on the `Button`. |
| `OverflowMenu` | `label`, `items: { id, label, icon?, tone?: 'danger', disabled? }[]`, `onSelect(id)`, `disabled`, `open`, `onOpenChange(open)` |
| `Field` | `label`, `description`, `error`, `id`. It labels the one `Input`, `Textarea`, `Select`, `Checkbox`, or `Switch` inside it, and links the description or error. A group or a `Slider` takes its own `label` instead. |
| `Input` | Native props, `size`, `invalid`. `type="date"` and `type="time"` work. |
| `Textarea` | Native props, `invalid` |
| `Select` | A native `<select>`: native props, `size`, `invalid`, `<option>` children |
| `Checkbox` | A native checkbox: native props, `onCheckedChange(checked)`, `round`, `size`, `children` as the label |
| `Switch` | `checked`, `defaultChecked`, `onCheckedChange(checked)`, `label`, `description`, `size`, `disabled`. In a form: `name`, `value = 'on'`, `required` |
| `ToggleButton` | `pressed`, `defaultPressed`, `onPressedChange(pressed)`, `description`, `size`, `children` |
| `SegmentedControl<T>` | `label`, `items: { value, label, icon?, disabled? }[]`, `value`, `defaultValue`, `onValueChange(value)`, `iconOnly`, `variant = 'track'`: `track` or `plain`, `size`, `disabled` |
| `RadioCardGroup`, `RadioCard` | Native radios: `name`, `value`, `defaultValue`, `onValueChange(value)`, `disabled`; each card has `value` and `disabled` |
| `Slider` | `label`, `value: number`, `defaultValue`, `onValueChange(value)`, `min`, `max`, `step`, `inverted`, `size`, `disabled`, `name`, `form` |

`Input`, `Textarea`, and `Select` keep React's own `value` and `onChange`.

## Overlays

`Dialog` and `Sheet` have the same parts: `Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogBody`, `DialogFooter`, `DialogClose`, and the same names with `Sheet`.

- `Dialog` takes `open`, `defaultOpen`, and `onOpenChange(open)`. `DialogTrigger` and `DialogClose` take `asChild`.
- The content is a native modal `<dialog>`, drawn where you put it. Do not put it inside another `<form>`.
- Escape, the close button, and a press on the backdrop call `onOpenChange(false)`. Leave `open` as it is to keep the dialog, such as to ask about unsaved changes.
- `DialogContent` must hold a `DialogTitle`. It draws a close button unless `showCloseButton={false}`. At 640px and below it is a bottom sheet. Set `avoidKeyboard` for a form, so its footer stays above the phone keyboard.
- Focus goes to the first control, or to `initialFocusRef`. React's `autoFocus` has no effect in a dialog. On close it goes to `finalFocusRef`, the trigger, or what had focus before. Safari does not focus a pressed button, so set `finalFocusRef` when you open a dialog without a `DialogTrigger`, a `TaskRow`, or an `OverflowMenu`.
- `DialogHeader` stays in view and takes `start` and `end` for actions beside the title, such as Cancel and Save. Set `showCloseButton={false}` with `end`.
- `SheetContent` slides in from `side = 'right'`, `left`, `top`, or `bottom`. Use `left` for navigation.
- A `<form>` can wrap the header, body, and footer directly inside the content.
- `ImageViewer` opens one image at full size: `open`, `defaultOpen`, `onOpenChange`, `title`, `src`, `alt`, `width`, `height`, `trigger`.

```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent avoidKeyboard>
    <form onSubmit={save}>
      <DialogHeader><DialogTitle>Edit task</DialogTitle></DialogHeader>
      <DialogBody><Field label="Title"><Input name="title" /></Field></DialogBody>
      <DialogFooter>
        <DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose>
        <Button type="submit">Save</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
```

## Display

| Component | Props |
| --- | --- |
| `Alert` | `tone = 'neutral'`: `neutral`, `info`, `success`, `warning`, `danger`. `danger` is `role="alert"`; the others are `role="status"`. |
| `Badge` | `tone`, as for `Alert` |
| `StatusLine` | `tone`: `info`, `success`, `warning`, `danger`. The state of a page or a section, as one sentence in `children`. An icon names the tone. It is not a live region: use `Alert` for news. |
| `AppHeader` | `brand`, `brandHref = '/'`, `links: { label, href, current? }[]`, `navLabel = 'Primary'`, `mainId = 'main'`. See [AppHeader](#appheader). |
| `SectionHeader` | `title`, `level = 2`: `1` or `2`, `id`, `actions`, `meta`, and `children` between the title and `meta`, such as a `StatusLine`. `id` goes on the heading. |
| `Change` | `direction`: `up` or `down`, `tone = 'neutral'`: `neutral`, `good`, or `bad`. A figure's change, in a small tinted chip. A screen reader hears the direction and "better" or "worse". |
| `Sparkline` | `values: (number \| null)[]`, `label`, `kind = 'line'`: `line` or `bar`, `marked`. See [Sparkline](#sparkline). |
| `CoverageStrip` | `values: (boolean \| null)[]`, `label`. See [CoverageStrip](#coveragestrip). |
| `InfoTip` | `label`, and the explanation as `children`. A definition or a method note behind an information icon, which opens on a press. It needs JavaScript, and a page without it shows no button. |
| `BarList<T>` | `label`, `items: { value, label, amount: number \| null }[]`, `total`, `formatValue(amount)`, `emptyLabel = 'No data'`, `value`, `onValueChange(value)`. See [BarList](#barlist). |
| `Surface` | `padding = 'default'`: `none`, `compact`, `default`. `asChild`. A plain panel, drawn as a `<section>`. For a title, actions, or a footer, use `Card`. |
| `Card` | Parts: `Card`, `CardHeader`, `CardTitle` (an `h3`; `asChild` for another level), `CardActions`, `CardBody`, `CardFooter`. Actions that do not fit beside the title wrap under it. |
| `Tabs` | Parts: `Tabs` (`value`, `defaultValue`, `onValueChange`, `activationMode`, `orientation`), `TabsList` (`label`, `size`, `loop`), `TabsTrigger` (`value`), `TabsContent` (`value`, `forceMount`). Each takes `asChild`. The arrow keys pass disabled tabs and follow the page's direction. A list that does not fit scrolls sideways, fades the edges that hide tabs, and keeps the selected tab in view. |
| `Breadcrumbs` | `items: { label, href? }[]`; the last item is the current page. `label = 'Breadcrumb'` |
| `Progress` | `label`, `value: number \| null`, `max = 100`, `getValueLabel(value, max)`. `null` is indeterminate. |
| `Score` | `score`, `max = 3` |
| `Figure` | `caption`, `number`, `children` |
| `Table` | `label` names the region that scrolls, `stack`. Put a native `<thead>` and `<tbody>` inside. See [Table](#table). |
| `DataTable<T>` | `label`, `columns`, `data`, `getRowId(row)`, `sort`, `defaultSort`, `onSortChange(sort)`, `groupBy(row)`, `selectedId`, `onRowOpen(row)`, `rowActions`, `filter`, `filterText(row)`, `pageSize`, `page`, `defaultPage`, `onPageChange(page)`, `onLoadMore()`, `loadOnScroll`, `total`, `manual`, `loading`, `error`, `onRetry()`, `empty`, `noMatches`. See [DataTable](#datatable). |
| `ThreadRecord` | `record`, `freshness = 'saved'`: `saved`, `streamed`, `stale`, or `partial`. `label = 'Thread record'`, `headingLevel = 2`: `2` or `3`, `graph`. See [ThreadRecord](#threadrecord). |
| `Kbd` | One key, as its text |
| `CodeBlock` | `code`, `language = 'text'`, `title`, `copyable = true`, `lineNumbers`, `wrap`, `variant = 'default'`: `default`, `compact`, `embedded`. `actions` |
| `Example` | `code`, `language = 'text'`, `caption`, and the live preview as `children` |

### AppHeader

The header of a small app, with six pages at most. It starts with a skip link, so give the page's `<main>` the id in `mainId`. Pages that do not fit scroll sideways, and the open one stays in view. A project site takes `SiteHeader` instead.

```tsx
<AppHeader brand="Workshop desk" links={[{ label: 'Overview', href: '/', current: true }, { label: 'Requests', href: '/requests' }]} />
<main id="main">…</main>
```

### Sparkline

The drawing of a small trend, and nothing else: no text, and nothing under a pointer. For a headline figure use a [`StatCard`](#statcard), which draws one from its `sparkline`.

- `null` is a gap that keeps its place, and `0` is a value. In a line, a value with a gap on both sides is a dot. A bar of zero is a stub.
- `kind="bar"` is for a count, and its bars start at zero. A line shows a shape, so its scale starts a little below its lowest value and never below zero, unless a value is.
- `label` names it for a screen reader, such as "Daily, 1 to 7 March", with the number of gaps. It does not show.
- `marked` is the place in `values` to mark, with a dot on a line, or by fading all the other bars.

### CoverageStrip

- `true` is a period whose data came, `false` is a missing one, and `null` is one when none was due, such as a day before a source started.
- A missing period is a short bar as well as a warning colour. Say what the bars mean once, near the strips.
- A screen reader hears `label` with the count, such as "North, 1 to 7 March, 5 of 7 recorded". List the missing periods as text on the page.

### BarList

```tsx
<BarList label="By workshop" total={{ value: 'all', label: 'All workshops', amount: 34 }} value={shown} onValueChange={setShown}
  items={[{ value: 'north', label: 'North', amount: 28 }, { value: 'tools', label: 'Tools', amount: 6 }, { value: 'annex', label: 'Annex', amount: null }]} />
```

- Amounts are zero or more. The bars share one scale from zero, and keep the order of `items`. `null` says `emptyLabel` and has no bar. `0` shows its value and an empty bar.
- With `onValueChange` each row is a button that filters what is beside it. The one in `value` is on. Without it the rows are plain text.
- `total` is a first row without a bar, for the whole or to clear the filter.
- The rows reach 8px past the list on both sides, so put it where there is that much room.

### Table

- Name each row in its first cell, a `<th scope="row">`. A link that is that cell's direct child opens the row: it covers the whole row, and only such a row has a hover fill. Other links and controls in the row stay above it.
- `data-numeric` on a `th` or `td` aligns a number, and its column's name, at the end.
- `aria-selected="true"` on a `tr` marks it as selected.
- A narrow table scrolls sideways. With `stack`, each row stacks instead in a place of 36rem or less. Give every `td` its column's name in `data-label`, and give the parts their table roles: `rowgroup`, `row`, `columnheader`, `rowheader`, and `cell`, because some browsers drop them when the layout changes. A table with a link or control in its header scrolls even with `stack`.
- With `stack` the table takes the width of its place. Do not put it in a place that takes its width from its content.
- The box reaches 8px past its place on both sides, so the text lines up with the content above it. Put it where there is that much room, such as in a page's padding or a `CardBody`.

### DataTable

```tsx
<DataTable
  label="Runs"
  data={runs}
  getRowId={run => run.id}
  columns={[
    { id: 'name', header: 'Run', cell: run => run.name, sortValue: run => run.name },
    { id: 'day', header: 'Day', cell: run => run.day, sortValue: run => run.finishedAt, descendingFirst: true, keepsGroups: true },
  ]}
  groupBy={run => ({ id: run.day, label: run.day })}
  selectedId={openId}
  onRowOpen={run => setOpenId(run.id)}
  rowActions={{ label: run => `Actions for ${run.name}`, items: run => [{ id: 'again', label: 'Run again' }], onSelect: (id, run) => act(id, run) }}
  empty="No runs yet"
/>
```

A column has `id`, `header`, and `cell(row)`, and these options:

| Option | What it does |
| --- | --- |
| `sortValue(row)` | Lets the column sort, by this text or number. `null`, `undefined`, and an empty text come last in both directions. Numbers come before text. Text ignores case, puts "Room 9" before "Room 10", and follows the language of the browser. |
| `descendingFirst` | The first press sorts from high to low. |
| `keepsGroups` | A sort by this column also puts the groups in its order. |
| `numeric` | Aligns the values, and the name, at the end. |
| `rowHeader` | The column names the row. The default is the first column. |
| `headerHidden` | Only screen readers get the name. The column does not sort. |
| `width` | A CSS width. |

- **Sort.** `sort` is `{ id, direction }`, with `ascending` or `descending`, or `null` for the order of `data`. Presses on one column go to its first direction, the other one, and `null`. Equal rows keep the order of `data`. A new sort goes back to the first row.
- **Groups.** `groupBy` returns `{ id, label }`. The groups stand in the order in which `data` first names them, and a sort orders the rows inside each one. A sort by a column with `keepsGroups` also moves the groups, so set it on the column that `groupBy` reads.
- **Open a row.** With `onRowOpen`, a press anywhere on a row opens it. The cell that names the row becomes a button, the row's one Tab stop for it, so it can hold no link or control. Controls in the other cells keep their own press. `selectedId` marks the open row.
- **On a server.** The table sorts text as English does until the page hydrates, and then in the language of the browser. Its buttons show from then on.
- **Row actions.** `rowActions` is `{ items(row), label(row), onSelect(id, row) }`. `items` takes the items of an `OverflowMenu`, and `label` names the menu. The menus stand in a last column named Actions. A row without items has no menu, and a table without any has no such column.
- **Filter.** Draw a `SearchField` and give its text to `filter`. A row stays when its `filterText(row)` has every word, in any case. `noMatches` shows when none does, and `empty` when `data` has no rows.
- **Pages.** `pageSize` shows the rows in pages, with the range and the total: "26 to 50 of 112". A new sort or filter goes to page 1.
- **Load more.** `onLoadMore` adds a button under the rows and "50 of 90" beside it, until `data` has `total` rows. `loadOnScroll` also runs it near the last row. Add the new rows to the end of `data`. `pageSize` has no effect then.
- **Rows from a server.** With `manual`, or with `onLoadMore`, the page holds only a part of the rows, so the table draws `data` as it is and does not sort, filter, or cut it. With `groupBy`, each run of rows from one group gets a heading, so send the rows in the order of their groups. Set `sort`, `page`, and `total`, and load again in `onSortChange` and `onPageChange`.
- **Loading and errors.** `loading` shows "Loading…" in place of `empty`, and stops the buttons under the rows. `error` keeps the rows and shows its text with **Try again**, which runs `onRetry`, or else `onLoadMore`. A screen reader hears each new count and error.
- **Narrow.** In a place of 36rem or less, each row stacks its values beside their column's names, and a "Sort by" list takes the place of the names that sort. A value that is empty leaves the view. The table takes the width of its place, so do not put it where the width comes from the content.

**Scroll in place.** The rows scroll under the header when the table's parent is a column flex box with a height:

```css
.page { display: flex; flex-direction: column; height: 100dvh; overflow-y: auto; }
```

- When the box is itself inside flex parents, give each one `min-height: 0`. A `max-height` is not enough: the box needs a height, or `flex: 1` in a parent that has one.
- The table takes the room its siblings leave, and a short table keeps its own height. Its pages, or its Load more button, stay under the rows.
- At 800px or less, and with less than 20rem of room, the table is as tall as its rows and the box around it scrolls, so give that box `overflow-y: auto`. In the second case the rows run past the place that the table has, so put nothing after the table.
- In any other place the table is as tall as its rows.
- A `Card` cuts off what does not fit, so a card around the table needs these rules. Without them the last rows can be out of reach. In a tall window with less than 20rem of room, the card's body scrolls, not the page.

```css
.table-card, .table-card > .fg-card__body { display: flex; flex-direction: column; min-height: 0; }
.table-card > .fg-card__body { overflow-y: auto; }
@media (width <= 800px), (height <= 40rem) { .table-card { flex: none; } }
```

- The header takes the fill of the page, `--color-bg`, or of a `Card`, `Dialog`, or `Surface` around it. On a panel of your own, set `--fg-data-table-surface` to its fill. A group heading is a band of `--color-surface-muted`.

As with `Table`, the box reaches 8px past its place on both sides.

### ThreadRecord

What an agent thread is doing and has done, for reading. It leads with the goal, the plan, and the results. Under them, each prompt opens to its work as a timeline: agents and what they started, votes, decisions, review rounds, and results. It has no callbacks and changes nothing.

```tsx
const [record, setRecord] = useState<ThreadRecordData>(saved)

<ThreadRecord record={record} freshness={connected ? 'streamed' : 'stale'} graph={<MyGraph />} />
```

`record` is version 1 of the `thread-record` skill's JSON. Check it against that skill's schema where it enters your app. The types here describe it: `ThreadRecordData`, `ThreadRecordEntry`, and the parts of an entry.

| The record says | The component shows |
| --- | --- |
| `refs.messageId` is a prompt's own `refs.messageId`, or its `id` | The entry under that prompt. Any other entry is under Unassigned work. |
| `refs.parentId` is the `refs.subagentId` of an agent | The entry inside that agent's row, and inside the newest version when the agent is revised. The row starts open when something in it failed or is blocked. |
| `supersedes`, or `refs.forkOf`, is the `id` of an entry | A button that goes there, on both entries. A goal, and an id that the record does not have, are plain text. |
| An entry is superseded | It stays in its place, struck through, and counts in no summary. Two or more in a row share one line. |
| A `goal` | The heading, from the newest goal that nothing replaced. Without a goal, the newest such prompt is the heading. |
| A `result`, or a `delivery` that is `done` | A line in the summary, newest first. The list is called Results when one of them has no `status`, and Done otherwise. |
| `plan-change` entries with a `status` | The numbered plan. A revised step keeps its first place, and a cancelled one is only in the history. |

- **Freshness.** You decide it, because the component subscribes to nothing. `stale` and `partial` add a warning.
- **Updates.** Pass a new record with the same `environmentId` and `threadId`. The open prompt and rows and the reader's place on the page stay. The focus stays too, and moves to the new version when a revision replaces the control that had it. Another thread starts afresh.
- **Safety.** Text is never markup, and a character that is invisible or reorders text shows as `�`. A link needs `http`, `https`, or a `t3-thread://v2/` address, with no credentials, query, or fragment. Any other address is left out, and the row says so. This does not remove a secret from the text.
- **Size.** From 640px of its own width, the prompts and the chosen one's work sit side by side. The newest 50 prompts show first, with a button for earlier ones.
- **Times** are in UTC.

### CodeBlock

- It colours `tsx`, `ts`, `jsx`, `js`, `json`, `css`, `html`, `yaml`, and `bash`. Any other language stays plain.
- [Shiki](https://shiki.style) does the colouring, in the browser and on demand. A page that shows no code block downloads none of it, and a server renders plain code. Installing this package installs Shiki too.
- Copy copies `code` exactly. When it fails, the block says so.
- Use `compact` for one command.

### useActiveSection

`useActiveSection({ targetIds })` gives the id of the section that the reader is in. It follows scrolling, and the page's `scroll-padding-top`. `SiteNav` uses it for `#id` links.

## Charts

`@filipgutica/react-ui/charts` uses [D3](https://d3js.org) for its scales and shapes, and React draws. Import `charts.css` after `styles.css`. An app without charts ships neither.

```tsx
import '@filipgutica/react-ui/charts.css'
import { LineChart } from '@filipgutica/react-ui/charts'

<LineChart
  title="Closed each week"
  categoryLabel="Week"
  data={[{ label: 'Week 9', north: 12, south: 7 }, { label: 'Week 10', north: null, south: 9 }]}
  series={[{ key: 'north', label: 'North' }, { key: 'south', label: 'South' }]}
/>
```

| Component | Props |
| --- | --- |
| `LineChart<K>` | `title`, `headingLevel`: `2` or `3`, `value`, `change`, `context`, `info`, `data: { label, [key]: number \| null }[]`, `series: { key, label, slot?, quiet? }[]`, `formatValue(value)`, `unit`, `note`, `categoryLabel = 'Period'` |
| `StackedBarChart<K>` | The same, and `orientation = 'vertical'`: `vertical` for a column per period, `horizontal` for a row per item with its total. Then `categoryLabel` is `Item` by default. |
| `FlowDiagram` | `title`, `headingLevel`, `value`, `change`, `context`, `info`, `formatValue(value)`, `unit`, and `note` as above, `columns: { label, nodes: { id, label, slot? }[] }[]`, `links: { source, target, value: number \| null }[]` |
| `Gauge` | `label`, `value: number \| null \| undefined`, `max`, `min = 0`, `formatValue(value)` |

These rules are for `LineChart` and `StackedBarChart`. The [flow diagram](#flow-diagram) and the [gauge](#gauge) have their own.

- `null` or a missing value is a gap, and `0` is a value. View data shows a gap as a dash named "no data". A bar's total that lacks a part says "partial", and one with no parts says "No data". A bar with nothing but zeros keeps a thin mark on the baseline. A part of zero in a taller bar has no mark, and the readout and View data give its value.
- Up to three series. More throws. With no series, such as after a filter, or no rows, the chart keeps its title and says "No data to show."
- A series' `slot` sets its colour and its mark: 1 is `--color-series-1` and a dot, 2 is `--color-series-2` and a square, 3 is `--color-series-3` and a diamond. It defaults to the series' position. Set it when a filter can hide other series, so each keeps its look. `quiet` draws a series in grey, and a line dashed, such as the period before. A second quiet line is dotted, and a third has dashes and dots. A quiet line also sits under the others, without a mark at its end. A quiet bar keeps its place in the stack.
- One line, alone or with quiet ones, has a fill that fades to zero, unless a value is negative. Two or more have no fill, and a mark at their latest value. A value with a gap on both sides has a mark too. With two or more series, the key names them with their latest values, and the period of one that is not the last.
- `value` is the chart's one figure, large under the title, `change` is a `Change` beside it, and `context` is a muted line under it. `info` goes behind an [`InfoTip`](#components) beside the title.
- Put a chart on a card. The gap between stacked bars takes the colour of `--color-surface-raised`.
- The plot takes Tab focus. The left and right arrow keys move between periods. With horizontal bars, the up and down arrow keys move between rows. A screen reader hears each value, or "no data", and Escape hides them. The View data button swaps the plot for a table of every value, at the same height. Without JavaScript, the page shows the table.
- Nothing animates.

### Flow diagram

- Columns are stages, and a link goes from a node to one in the next column. An `id` is unique in the whole diagram. A link that skips a column, an unknown or repeated `id`, a repeated pair, or a negative value throws.
- Every bar and ribbon is on one scale. A bar is as tall as the larger side of its node, and the tooltip gives both sides when they differ. The diagram grows taller with its nodes, so their labels never meet.
- A link of `null`, or of anything that is not a finite number, is no data. It has no ribbon, and the totals it belongs to say "partial". So does the total of a node when either side lacks a value, unless the other side is complete and adds up to the same. A side with no value at all reads as "no data". A node with no values says "No data" and has no bar. A node that measured `0` has a thin bar. With no measured link at all, the diagram says "No data to show."
- `slot` is the colour of a node: `--color-series-1` by default, `-2`, or `-3`. A ribbon fades from the colour of its source to the colour of its target. The names carry the meaning, so nodes can share a colour.
- It takes Tab focus once. The left and right arrow keys follow the flow from a node to its link to the next node. The up and down arrow keys move between the nodes of a column, or the links between two columns. A screen reader hears the value, and a link's share of what leaves its source. Escape hides them. A pointer or a finger reads the same.
- View data is a table of every link, then the totals of every node. A server renders the table.

### Gauge

- `null`, `undefined`, or a number that is not finite is no data: the gauge says so, has a dotted arc, and is an image named "<label>: no data". A measured `0` has a mark at the start of the arc, and is a `meter`.
- A value past an end keeps its number. The arc stops, a line crosses its end, and the text says "above" or "below" that end. `aria-valuenow` stays in the range, and `aria-valuetext` has the true number.
- When `max` is the same as `min`, such as a limit of zero, there is no scale to fill. The gauge keeps the number and the limit as text, has an empty arc, and is an image whose name has both. A `max` below `min`, or an end that is not finite, throws.
- It sets no thresholds and gives no verdict. It draws on a server, takes no focus, and has no `className`. Give it a place in your own layout.

## VS Code themes

`@filipgutica/react-ui/theme` applies a VS Code color theme to a page. It needs `@filipgutica/design-system`, whose mapper reads the file, so install that too.

```ts
import { applySemanticTheme, parseVsCodeTheme } from '@filipgutica/react-ui/theme'

const theme = parseVsCodeTheme({ source, fileName: 'night-owl.json' })
applySemanticTheme({ root: document.documentElement, theme })
```

| Export | What it does |
| --- | --- |
| `parseVsCodeTheme({ source, fileName })` | Reads JSON, with comments and trailing commas, and returns a `NormalizedTheme`. A file without a name takes `fileName`. |
| `applySemanticTheme({ root, theme })` | Sets the theme's custom properties inline on `root`, `data-theme` to its appearance, and the class `high-contrast` for a high-contrast theme. `theme: null` clears what the last call set. |
| `isNormalizedTheme(value)` | Whether a value that you stored is still a theme that `applySemanticTheme` can apply. |
| `ThemeValidationError` | What `parseVsCodeTheme` throws. `code` is `malformed-json`, `invalid-shape`, or `missing-colors`. |

- `theme.problems` lists the contrast checks that the theme fails. The theme still applies, in its own colours.
- The package has no styles for `high-contrast`. The class is there for your own.
- `useSiteAppearance` sets `data-theme` too. Pass it `applyToRoot: false`, apply your theme, and call `applySiteAppearance` after you clear it. `SiteHeader`'s own picker always sets it, so give the header `children` or apply your theme again after a choice.

## Project sites

Import these from `@filipgutica/react-ui/site`, and load `site.css` after `styles.css`.

| Export | Props |
| --- | --- |
| `SiteHeader` | `project`, `links = []`: `{ label, href, current? }[]`, `projectsUrl`, `children` in place of the appearance picker |
| `SiteNav` | `label`, `groups: { label?, items: { label, href, current?, code?, terms? }[] }[]`, `contents`: the same shape, with `#id` links, `find: { label, noun? }`, `destinationRef` |
| `SiteAppearancePicker` | `value`, `onValueChange(choice)`, `label`, `size` |
| `SkipLink` | `targetId = 'main'`. It moves focus and the page to the start of that element, below the page's `scroll-padding-top`, and leaves the address alone. |
| `Capture` | `items: { id, label, html, command? }[]`, `label`, `idPrefix = 'frame-'`, `value`, `defaultValue`, `onValueChange(id)`, `renderCaption(item)` |
| `CommandList` | `items: { command, description? }[]`, `copyable = true`, `commandHeader`, `descriptionHeader`, `renderCommand(item)` |
| `Prose` | Type for native headings, paragraphs, and lists. `asChild` |
| `Steps` | An `<ol>` of steps. Start each `<li>` with a heading. |
| `useSiteAppearance` | Returns `choice`, `appearance`, and `chooseAppearance(choice)`. `applyToRoot = true` sets `data-theme` on `<html>`. |

- **Project menu.** `project` is the id of your site in the [shared list](https://filipgutica.github.io/react-ui/projects.json). The menu shows its built-in copy first, then the shared list. When the shared list is older and lacks your site, the menu keeps your entry. `projectsUrl={null}` requests nothing.
- **Appearance.** Every project site shares one choice, in `localStorage` under `tool-site-theme`. To apply it before the first paint, serve `siteThemeBootScript` as a blocking script in `<head>`. It is a file, not an inline script, when your policy has no inline scripts.
- **Navigation.** At 800px and below `SiteNav` is a button that opens a drawer. Give `destinationRef` your page's heading with `tabIndex={-1}`, so focus goes there after the reader picks a page. `/` focuses Find. The reader can turn that key off, and every project site keeps the choice, under `tool-site-shortcuts`. In the drawer, a group with the same `label` as `SiteNav` shows no heading of its own, because the drawer's title says it.
- **On this page.** When `SiteNav` holds a site's pages, `contents` takes the open page's sections. In `fg-site-docs` they are a list beside `main` that marks the section in view, and a closed menu above `main` when the page is too narrow for three columns. On phones they come first in the drawer, and leave it while Find has a query. Only a phone with scripts off shows the menu there. `SiteNav` then draws two elements, so put it directly in `fg-site-docs`, before `main`.
- **Terminal captures.** `html` goes into the page unescaped. Pass only markup that is checked in with your site. It needs one root element, such as `<pre class="term">`, and can use the classes of the capture converter: `tf0` to `tf15`, `tb0` to `tb15`, `tf-dim`, `tf-bg`, `tb-fg`, `tbold`, `tital`, and `tul`. `#frame-<id>` opens a tab. Set `--site-capture-bg`, `--t-bg`, `--t-fg`, `--t-dim`, or `--t0` to `--t15` on `:root` for a palette of your own.
- **Without JavaScript.** A server's markup shows everything that works without a script: the project menu, every capture, and the navigation, which on phones is a menu that opens in place. Copy, Wrap lines, and the appearance picker keep their room and stay hidden until the page hydrates. With scripts turned off they take no room. The tabs, Full size, Find, and the shortcuts switch are not there before that.
- **Astro.** Render `fg-site-docs` and its direct children in one React component, and give that component `client:load`. An island for each part puts an `<astro-island>` between them, and the page's layout does not reach through it. Page content can still come in as a slot in `main`. Set `renderCaption` and `renderCommand` in that component too, because an `.astro` file cannot pass a function to an island.

### Page classes

`site.css` also has classes for a page's own elements. The [example page](https://filipgutica.github.io/react-ui/project-site.html) uses them all but the frame.

| Class | Use |
| --- | --- |
| `fg-site-docs` | Around the whole page. `SiteHeader`, `SiteNav`, `main`, and the footer are its direct children. |
| `fg-site-frame`, `fg-site-frame--wide` | A centred frame, for a page without `fg-site-docs`. `--site-frame` and `--site-gutter` change it. |
| `fg-site-hero`, `fg-site-hero__lede`, `fg-site-hero__aside` | The first section: a large `h1`, then two columns at 1024px and above. |
| `fg-site-meta` | A small, muted label or note. |
| `fg-site-facts` | A `<dl>` of short labels and values, with a `<div>` for each pair. |
| `fg-site-definitions` | A `<dl>` of terms and meanings, with `<dt>` and `<dd>` as direct children. |
| `fg-site-legend` | A `<dl>` that explains a capture, with a `<div>` for each pair. `--site-legend-column` is the least width of a column. |
| `fg-site-steps__result` | The last paragraph in `Steps`. |
| `fg-site-footer` | The footer: a link, then a `<nav>`. |
| `fg-site-sr-only` | Text for a screen reader only. |

- `fg-site-docs` also styles the native elements inside it: headings, paragraphs, links, `code`, `kbd`, and the focus ring. It sets the page's background and type on `<body>`, and makes in-page links glide unless the reader prefers reduced motion. A script that moves the page passes `behavior: 'instant'`.
- Those element rules are in `@layer base`, so every component and every rule of yours outside that layer wins.
- At 640px and below `fg-site-docs` hides one or two header links. Repeat them on the page, as a fact and in the footer.
