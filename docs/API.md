# API

Every component is a named export of `@filipgutica/react-ui`. Importing JavaScript never loads CSS, and no component writes a `<style>` element, so they work under `style-src 'self'`.

- Each component passes `className`, `style`, `ref`, `data-*`, `aria-*`, and its element's other native props to the element it draws. `SearchField`, `Checkbox`, `Switch`, and `RadioCard` draw a wrapper: it takes `className` and `style`, and the control takes the rest.
- `sm`, `md` (the default), and `lg` are the control sizes. At 800px and below every size has a 44px target. A small filled button still draws 32px inside it.
- State props are controlled or uncontrolled, as in React: `value` with `onValueChange`, `checked` with `onCheckedChange`, `open` with `onOpenChange`, or a `default*` prop.

## Tasks

| Component | Props |
| --- | --- |
| `TaskList` | `label` names the `<ul>`. |
| `TaskRow` | `title`, `checked`, `defaultChecked`, `onCheckedChange(checked)`, `onEdit()`, `editLabel = 'Edit'`, `meta`, `actions`, `note`, `disabled` |
| `QuickEntry` | `label`, `onAdd(text)`, `value`, `defaultValue`, `onValueChange(text)`, `placeholder`, `addLabel = 'Add'`, `busy`, `inputRef`, `inputProps`, `children` |
| `ChipGroup<T>` | `label`, `items: { value, label, detail?, dateTime?, disabled? }[]`, `value`, `defaultValue`, `onValueChange(value)`, `disabled` |
| `StatTiles` | A grid for tiles: two to a row on phones. |
| `StatTile` | `label`, `value`, `unit`, `context`, `icon`, `current`, and one of `href`, `onClick`, or `asChild` |
| `UndoBar` | `open`, `onOpenChange(open)`, `message`, `onUndo()`, `undoLabel = 'Undo'`, `duration = 10000` |
| `SearchField` | `label`, `value`, `defaultValue`, `onValueChange(text)`, `size`, and native input props |

### TaskRow

A row is an `<li>`, so put it in a `TaskList`. It holds sibling targets that never overlap, each at least 44px on a phone:

1. A round check, named by `title`.
2. An edit button, named "Edit", the title, and the `meta` text. Without `onEdit` the title is plain text.
3. `actions`, such as one `OverflowMenu`.

`meta` holds text or badges only, because it is inside the edit button. `note` is a line under the row, such as "Not saved" with a Retry button. `disabled` dims the check and the title, and leaves `actions` and `note` as they are.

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

### StatTile

`href` draws a link and `current` sets `aria-current="page"`. `onClick` draws a button and `current` sets `aria-pressed`. `asChild` draws your router's link: `<StatTile asChild label="Today" value={3}><Link to="/today" /></StatTile>`. With none of them the tile is static.

### UndoBar

Keep it mounted and set `open`. It announces `message`, calls `onOpenChange(false)` after `duration` milliseconds, and pauses while the pointer or focus is on it or the page is hidden. A new `message` restarts the time. Undo calls `onUndo`, then `onOpenChange(false)`, and the button leaves the page, so move focus in `onUndo` when the reader needs it, such as to the restored row.

## Actions and fields

| Component | Props |
| --- | --- |
| `Button` | `variant = 'primary'`: `primary`, `secondary`, `ghost`, `danger`, `text`. `size`, `loading`, `iconOnly`, `asChild`. While `loading` it ignores presses and keeps focus. With `asChild`, put `onClick` on the `Button`. |
| `OverflowMenu` | `label`, `items: { id, label, icon?, tone?: 'danger', disabled? }[]`, `onSelect(id)`, `disabled` |
| `Field` | `label`, `description`, `error`, `id`. It labels the one `Input`, `Textarea`, `Select`, `Checkbox`, or `Switch` inside it, and links the description or error. A group or a `Slider` takes its own `label` instead. |
| `Input` | Native props, `size`, `invalid`. `type="date"` and `type="time"` work. |
| `Textarea` | Native props, `invalid` |
| `Select` | A native `<select>`: native props, `size`, `invalid`, `<option>` children |
| `Checkbox` | A native checkbox: native props, `onCheckedChange(checked)`, `round`, `size`, `children` as the label |
| `Switch` | `checked`, `defaultChecked`, `onCheckedChange(checked)`, `label`, `description`, `size`, `disabled` |
| `ToggleButton` | `pressed`, `defaultPressed`, `onPressedChange(pressed)`, `description`, `size`, `children` |
| `SegmentedControl<T>` | `label`, `items: { value, label, icon?, disabled? }[]`, `value`, `defaultValue`, `onValueChange(value)`, `iconOnly`, `size`, `disabled` |
| `RadioCardGroup`, `RadioCard` | Native radios: `name`, `value`, `defaultValue`, `onValueChange(value)`, `disabled`; each card has `value` and `disabled` |
| `Slider` | `label`, `value: number`, `defaultValue`, `onValueChange(value)`, `min`, `max`, `step`, `size`, `disabled` |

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
| `Card` | Parts: `Card`, `CardHeader`, `CardTitle` (an `h3`; `asChild` for another level), `CardActions`, `CardBody`, `CardFooter` |
| `Tabs` | Parts: `Tabs` (`value`, `defaultValue`, `onValueChange`), `TabsList` (`label`, `size`), `TabsTrigger` (`value`), `TabsContent` (`value`) |
| `Breadcrumbs` | `items: { label, href? }[]`; the last item is the current page. `label = 'Breadcrumb'` |
| `Progress` | `label`, `value: number \| null`, `max = 100`. `null` is indeterminate. |
| `Score` | `score`, `max = 3` |
| `Figure` | `caption`, `number`, `children` |
