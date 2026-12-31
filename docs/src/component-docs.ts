export interface PropDoc {
  name: string
  type: string
  description: string
  default?: string
  required?: true
}

export interface ComponentDoc {
  slug: string
  title: string
  /** The entry it comes from. */
  from: '@filipgutica/react-ui' | '@filipgutica/react-ui/charts' | '@filipgutica/react-ui/site'
  summary: string
  /** The cases it fits, and the ones that need another component, when a reader could pick wrong. */
  when?: { use: readonly string[], avoid: readonly string[] }
  usage: readonly string[]
  /** What the demo shows. */
  example: string
  /** Every exported part, with the props that this package adds to the native ones. */
  parts: Readonly<Record<string, readonly PropDoc[]>>
  /** A file in `examples` that shows more of it. */
  more?: { example: string, title: string, description: string }
  /** Other names a reader may type in Find. */
  terms?: string
}

export interface ComponentGroup {
  label: string
  components: readonly ComponentDoc[]
}

const prop = (name: string, type: string, description: string, defaultValue?: string): PropDoc =>
  defaultValue === undefined ? { name, type, description } : { name, type, description, default: defaultValue }
const need = (name: string, type: string, description: string): PropDoc => ({ name, type, description, required: true })

const size = prop('size', "'sm' | 'md' | 'lg'", 'The control height. Every size is a 44px target at 800px and below.', "'md'")
const invalid = prop('invalid', 'boolean', 'Marks the value as wrong. An error on the Field around it does this for you.', 'false')
const disabled = prop('disabled', 'boolean', 'Turns the control off.', 'false')
const tone = prop('tone', "'neutral' | 'info' | 'success' | 'warning' | 'danger'", 'What the message means.', "'neutral'")
const asChild = (what: string) => prop('asChild', 'boolean', `Draws the single child, such as ${what}, as this part.`, 'false')

const core = (doc: Omit<ComponentDoc, 'from'>): ComponentDoc => ({ from: '@filipgutica/react-ui', ...doc })
const chart = (doc: Omit<ComponentDoc, 'from'>): ComponentDoc => ({ from: '@filipgutica/react-ui/charts', ...doc })
const site = (doc: Omit<ComponentDoc, 'from'>): ComponentDoc => ({ from: '@filipgutica/react-ui/site', ...doc })

const dialogParts = (name: 'Dialog' | 'Sheet') => ({
  [name]: [
    prop('open', 'boolean', 'Whether it is open. Set it with onOpenChange.'),
    prop('defaultOpen', 'boolean', 'Whether it starts open.', 'false'),
    prop('onOpenChange', '(open: boolean) => void', 'Asks to open or close. Leave open as it is to keep the dialog.'),
    prop('children', 'ReactNode', 'The trigger and the content.'),
  ],
  [`${name}Trigger`]: [asChild('a Button')],
  [`${name}Content`]: [
    ...name === 'Sheet' ? [prop('side', "'top' | 'right' | 'bottom' | 'left'", 'The edge it slides in from. Use left for navigation.', "'right'")] : [],
    prop('showCloseButton', 'boolean', 'Draws the close button in the corner.', 'true'),
    prop('closeLabel', 'string', "The close button's accessible name.", "'Close'"),
    prop('avoidKeyboard', 'boolean', 'Keeps a bottom sheet above the phone keyboard. Set it for a form.', 'false'),
    prop('initialFocusRef', 'RefObject<HTMLElement | null>', 'What takes focus on open. The default is the first control.'),
    prop('finalFocusRef', 'RefObject<HTMLElement | null>', 'What takes focus on close. The default is the trigger, or what had focus before.'),
  ],
  [`${name}Header`]: [
    prop('start', 'ReactNode', 'An action before the title, such as Cancel.'),
    prop('end', 'ReactNode', 'An action after the title, such as Save. Turn the close button off with it.'),
  ],
  [`${name}Title`]: [],
  [`${name}Description`]: [],
  [`${name}Body`]: [],
  [`${name}Footer`]: [],
  [`${name}Close`]: [asChild('a Button')],
})

const chartProps = [
  need('title', 'string', 'The heading. It names the figure.'),
  prop('headingLevel', '2 | 3', 'The level of the heading.', '2'),
  prop('value', 'ReactNode', 'The one figure that the chart is about, large under the title.'),
  prop('change', 'ReactNode', 'A Change, beside value.'),
  prop('context', 'ReactNode', 'A muted line under value, such as what the change is against.'),
  prop('info', 'ReactNode', 'A definition or a method note, behind an information icon beside the title.'),
  need('data', 'readonly { label: string, [key]: number | null }[]', 'One row for each period or item, each with its own label. null, or a missing key, is a gap. 0 is a value.'),
  need('series', 'readonly { key: string, label: string, slot?: 1 | 2 | 3, quiet?: boolean }[]', 'Up to three. slot sets the colour and the mark, and is the position by default. Set it when a filter can hide another series. quiet draws a grey dashed line, for a period to compare with.'),
  prop('formatValue', '(value: number) => string', 'Writes a value on the axis, in the key, in the tooltip, and in View data. The default keeps two decimals.', 'defaultFormat'),
  prop('unit', 'string', 'What the values count, for the caption of View data.'),
  prop('note', 'ReactNode', 'A sentence under the key, such as why a value is missing.'),
]

const taskRowProps = [
  need('title', 'string', 'The task. It names the check.'),
  prop('checked', 'boolean', 'Whether the task is done. Set it with onCheckedChange.'),
  prop('defaultChecked', 'boolean', 'Whether the task starts done.', 'false'),
  prop('onCheckedChange', '(checked: boolean) => void', 'Runs when the reader presses the check.'),
  prop('onEdit', '() => void', 'Opens the editor. Without it the title is plain text.'),
  prop('editLabel', 'string', "The verb that starts the edit button's name.", "'Edit'"),
  prop('meta', 'ReactNode', 'Text or badges under the title. It sits inside the edit button, so it holds no controls.'),
  prop('note', 'ReactNode', 'A line under the row that may hold a control, such as Not saved with Retry.'),
  disabled,
]

export const componentGroups: readonly ComponentGroup[] = [
  {
    label: 'Actions',
    components: [
      core({
        slug: 'button',
        title: 'Button',
        summary: 'Runs an action. While it is busy it shows a spinner and keeps focus.',
        usage: [
          'Use one primary button for the main action in a group, and secondary or ghost for the others.',
          'Keep danger for actions that destroy something.',
          'For a lone icon, set iconOnly and name the button with aria-label.',
          'For navigation, set asChild and put a link inside.',
        ],
        example: 'One primary action, with a secondary and a ghost action beside it.',
        parts: {
          Button: [
            prop('variant', "'primary' | 'secondary' | 'ghost' | 'danger' | 'text'", 'How much the button stands out.', "'primary'"),
            size,
            prop('loading', 'boolean', 'Shows a spinner and ignores presses. The button keeps focus, which disabled would drop.', 'false'),
            prop('iconOnly', 'boolean', 'Holds one icon and no text: a circle, or a quiet tile when ghost.', 'false'),
            prop('asChild', 'boolean', 'Draws the single child, such as a link, as the button. Put onClick on the Button.', 'false'),
          ],
        },
        more: { example: 'buttons', title: 'Variants and sizes', description: 'Every variant and size, with the busy, disabled, and icon-only forms.' },
        terms: 'link cta icon loading',
      }),
      core({
        slug: 'info-tip',
        title: 'Info tip',
        summary: 'A definition or a method note behind an information icon.',
        usage: [
          'Put it beside the title or the label that it explains.',
          'It opens on a press, so it works by touch and keyboard. Escape or a press outside closes it.',
          'Keep it to a sentence or two. Put a warning, an error, or a step the reader needs on the page.',
        ],
        example: 'Press the icon to read how the figure is counted.',
        parts: {
          InfoTip: [
            need('label', 'string', "The button's accessible name, such as About requests closed."),
            need('children', 'ReactNode', 'The explanation.'),
          ],
        },
        terms: 'help tooltip popover definition hint explain',
      }),
      core({
        slug: 'overflow-menu',
        title: 'Overflow menu',
        summary: 'Holds the secondary actions of a row, a card, or a toolbar behind a More button.',
        usage: [
          'Use it for two or more secondary actions, with the most used first. Keep the main action as a button.',
          'Name what it acts on in label, such as More actions for Buy milk.',
          'A danger item always goes last, after a line. Confirm it in a dialog.',
          'The menu closes and gives focus back before onSelect runs, so a dialog that you open returns focus to the menu button.',
        ],
        example: 'Export is off. Delete goes last, after a line.',
        parts: {
          OverflowMenu: [
            need('label', 'string', "The button's accessible name."),
            need('items', "readonly { id, label, icon?, tone?: 'danger', disabled? }[]", 'The actions.'),
            need('onSelect', '(id: string) => void', 'Runs with the chosen id, after the menu closes.'),
            disabled,
            prop('open', 'boolean', 'Opens the menu from somewhere else too, such as a right click. Set it with onOpenChange.'),
            prop('onOpenChange', '(open: boolean) => void', 'Asks to open or close.'),
          ],
        },
        terms: 'dropdown kebab more context',
      }),
    ],
  },
  {
    label: 'Fields',
    components: [
      core({
        slug: 'field',
        title: 'Field',
        summary: 'Gives one control a visible label, and links its description or error.',
        usage: [
          'Put one Input, Textarea, Select, Checkbox, or Switch inside.',
          'Use description for a format or a limit. An error replaces it and marks the control invalid.',
          'A group or a Slider takes its own label instead.',
        ],
        example: 'The description is read out with the input.',
        parts: {
          Field: [
            need('label', 'ReactNode', 'The visible label.'),
            prop('description', 'ReactNode', 'A format or a limit.'),
            prop('error', 'ReactNode', 'What to fix. It replaces the description.'),
            prop('id', 'string', "The control's id. The field makes one when you set none."),
          ],
        },
        more: { example: 'fields', title: 'Every kind of field', description: 'A limit, an error, a time, a select, and a text area.' },
        terms: 'form label help error',
      }),
      core({
        slug: 'input',
        title: 'Input',
        summary: 'A native input for one line of text.',
        usage: [
          'Put it in a Field, or name it with aria-label.',
          "Set type to match the text. It keeps React's own value and onChange.",
          'On a touch screen its text is 16px, so iOS does not zoom the page.',
        ],
        example: 'An email field without a visible label.',
        parts: { Input: [size, invalid] },
        terms: 'text field email date time',
      }),
      core({
        slug: 'search-field',
        title: 'Search field',
        summary: 'A search input with a magnifier. Escape clears it.',
        usage: [
          'Use it to filter the list below it as the reader types.',
          'Name it in label. The magnifier stands in for a visible label.',
          'Set shortcut when a key on your page focuses the field. The field shows the key, and your page listens for it.',
        ],
        example: 'Filters a short list as you type.',
        parts: {
          SearchField: [
            need('label', 'string', 'Names the search, such as Search tasks.'),
            prop('value', 'string', 'The text. Set it with onValueChange.'),
            prop('defaultValue', 'string', 'The text at the start.', "''"),
            prop('onValueChange', '(value: string) => void', 'Runs as the reader types, and when Escape clears the field.'),
            prop('shortcut', 'string', 'The key that focuses the field, such as /. It shows while the field is empty.'),
            size,
            invalid,
          ],
        },
        terms: 'find filter',
      }),
      core({
        slug: 'select',
        title: 'Select',
        summary: "A native select, so phones show their own picker.",
        usage: [
          'Use it for a list of known choices that does not fit on one line.',
          'Put it in a Field, or name it with aria-label.',
          'Its children are native option elements.',
        ],
        example: 'Filters by status.',
        parts: { Select: [size, invalid] },
        terms: 'dropdown combobox options',
      }),
      core({
        slug: 'slider',
        title: 'Slider',
        summary: 'Picks one number from a range.',
        usage: [
          'Use it for a value the reader adjusts by feel. For an exact number, use an Input.',
          'Show the value beside it when it matters.',
          'The arrow keys move one step, and Page Up and Page Down move ten.',
        ],
        example: 'The value is shown below the slider.',
        parts: {
          Slider: [
            need('label', 'string', "The thumb's accessible name."),
            prop('value', 'number', 'The number. Set it with onValueChange.'),
            prop('defaultValue', 'number', 'The number at the start.', 'min'),
            prop('onValueChange', '(value: number) => void', 'Runs while the reader drags or presses a key.'),
            prop('min', 'number', 'The lowest value.', '0'),
            prop('max', 'number', 'The highest value.', '100'),
            prop('step', 'number', 'The distance between values.', '1'),
            prop('inverted', 'boolean', 'Puts the lowest value at the other end.', 'false'),
            prop('name', 'string', "The form field's name."),
            prop('form', 'string', 'The id of its form, when it is outside that form.'),
            size,
            disabled,
          ],
        },
        terms: 'range number',
      }),
      core({
        slug: 'textarea',
        title: 'Textarea',
        summary: 'A native text area for more than one line.',
        usage: ['Put it in a Field, or name it with aria-label.', 'The reader can drag it taller.'],
        example: 'Four lines tall at the start.',
        parts: { Textarea: [invalid] },
        terms: 'multiline notes text',
      }),
    ],
  },
  {
    label: 'Choices',
    components: [
      core({
        slug: 'checkbox',
        title: 'Checkbox',
        summary: 'A native checkbox for one choice that does not depend on others.',
        usage: [
          'Its children are the label. Without them, name it with aria-label.',
          'Use a Switch for a setting that applies at once.',
          'round draws the circle that a task uses.',
        ],
        example: 'Pressing the label changes it too.',
        parts: {
          Checkbox: [
            prop('onCheckedChange', '(checked: boolean) => void', 'Runs with the new state.'),
            prop('round', 'boolean', "Draws a circle, as a task's check has.", 'false'),
            size,
          ],
        },
        more: { example: 'choices', title: 'Every kind of choice', description: 'Checkboxes, a switch, a segmented control, radio cards, a toggle button, and a slider together.' },
        terms: 'tick form',
      }),
      core({
        slug: 'chip-group',
        title: 'Chip group',
        summary: 'A row of shortcuts with one selected, such as due dates.',
        usage: [
          'Pressing the selected chip changes nothing, so give the group an item that resets it, such as No date.',
          'Use detail for what the chip stands for, such as the exact time.',
          'The component works out no dates. Your app does.',
        ],
        example: 'Each due date shows its exact time.',
        parts: {
          ChipGroup: [
            need('label', 'string', 'Names the group.'),
            need('items', 'readonly { value, label, detail?, dateTime?, disabled? }[]', 'The chips. dateTime puts the detail in a time element.'),
            prop('value', 'T | null', 'The selected value, or null for none. Set it with onValueChange.'),
            prop('defaultValue', 'T | null', 'The value at the start.', 'null'),
            prop('onValueChange', '(value: T) => void', 'Runs with the new value.'),
            disabled,
          ],
        },
        terms: 'preset filter pill',
      }),
      core({
        slug: 'radio-card',
        title: 'Radio card',
        summary: 'Native radios drawn as cards, for options that need a description.',
        usage: [
          'Name the group with aria-label or aria-labelledby.',
          'Put no controls inside a card.',
          'For short options that fit on one line, use a SegmentedControl.',
        ],
        example: 'The arrow keys move between the two plans.',
        parts: {
          RadioCardGroup: [
            prop('name', 'string', "The form field's name. The group makes one when you set none."),
            prop('value', 'string | null', 'The selected card. Set it with onValueChange.'),
            prop('defaultValue', 'string | null', 'The card selected at the start.', 'null'),
            prop('onValueChange', '(value: string) => void', 'Runs with the new value.'),
            disabled,
          ],
          RadioCard: [need('value', 'string', "The card's value.")],
        },
        terms: 'option choice group',
      }),
      core({
        slug: 'segmented-control',
        title: 'Segmented control',
        summary: 'Picks one of two to five short options that apply at once.',
        usage: [
          'Use it when every option fits on one line, such as a view.',
          'For a longer list, use a Select. For options with a description, use a RadioCardGroup.',
          'With iconOnly, the label is still the accessible name and the tooltip.',
        ],
        example: 'Picks a view.',
        parts: {
          SegmentedControl: [
            need('label', 'string', 'Names the group.'),
            need('items', 'readonly { value, label, icon?, disabled? }[]', 'The options, in order.'),
            prop('value', 'T', 'The selected value. Set it with onValueChange.'),
            prop('defaultValue', 'T', 'The value at the start.'),
            prop('onValueChange', '(value: T) => void', 'Runs with the new value.'),
            prop('iconOnly', 'boolean', 'Shows only the icons.', 'false'),
            prop('variant', "'track' | 'plain'", 'plain has no track, for a choice inside a card.', "'track'"),
            size,
            disabled,
          ],
        },
        terms: 'toggle group tabs view',
      }),
      core({
        slug: 'switch',
        title: 'Switch',
        summary: 'Turns one setting on or off at once.',
        usage: [
          'Use it when the change applies without a Save button.',
          'Keep the label the same in both states.',
          'Name it with label, with a Field, or with aria-label.',
        ],
        example: 'The description is read out with the switch.',
        parts: {
          Switch: [
            prop('label', 'ReactNode', 'The visible label.'),
            prop('description', 'ReactNode', 'Help under the label.'),
            prop('checked', 'boolean', 'Whether it is on. Set it with onCheckedChange.'),
            prop('defaultChecked', 'boolean', 'Whether it starts on.', 'false'),
            prop('onCheckedChange', '(checked: boolean) => void', 'Runs with the new state.'),
            prop('value', 'string', 'What a form sends while it is on. Left out, it is "on".'),
            prop('required', 'boolean', 'Stops a form while it is off.', 'false'),
            size,
            disabled,
          ],
        },
        terms: 'toggle setting',
      }),
      core({
        slug: 'toggle-button',
        title: 'Toggle button',
        summary: 'A card-sized button that stays pressed.',
        usage: ['Use it for a choice that changes what is around it.', 'For a plain setting, use a Switch.'],
        example: 'Pressing it changes the text below.',
        parts: {
          ToggleButton: [
            prop('description', 'ReactNode', 'A second line under the label.'),
            prop('pressed', 'boolean', 'Whether it is pressed. Set it with onPressedChange.'),
            prop('defaultPressed', 'boolean', 'Whether it starts pressed.', 'false'),
            prop('onPressedChange', '(pressed: boolean) => void', 'Runs with the new state.'),
            size,
            disabled,
          ],
        },
        terms: 'pressed',
      }),
    ],
  },
  {
    label: 'Feedback',
    components: [
      core({
        slug: 'alert',
        title: 'Alert',
        summary: 'A message about the work near it, which a screen reader announces.',
        usage: [
          'Say what happened and what to do next.',
          'danger interrupts a screen reader. The other tones wait.',
          'For a short label that needs no announcement, use a Badge.',
        ],
        example: 'A finished import.',
        parts: { Alert: [tone] },
        more: { example: 'status', title: 'Alerts, badges, and progress', description: 'The parts that report a state, together.' },
        terms: 'banner callout notice message',
      }),
      core({
        slug: 'status-line',
        title: 'Status line',
        summary: 'The state of a page or a section in one sentence.',
        usage: ['Write one sentence with the numbers behind it.', 'The icon repeats the tone in its shape and its name.', 'For a message that needs a panel or an action, use Alert.'],
        example: 'A page whose data is complete.',
        parts: { StatusLine: [need('tone', "'info' | 'success' | 'warning' | 'danger'", 'What the sentence means.')] },
        terms: 'health state message',
      }),
      core({
        slug: 'change',
        title: 'Change',
        summary: 'How a figure moved, beside it.',
        usage: [
          'Use it in the change of a stat card or a chart.',
          'direction is where the figure went, and tone is whether that is good. A lower error rate is down and good.',
          'Leave tone neutral when more is neither good nor bad.',
          'Compare two complete periods of the same length, and name the earlier one in the context.',
        ],
        example: 'A better, a worse, and a neutral change.',
        parts: {
          Change: [
            prop('direction', "'up' | 'down'", 'Draws a triangle. A screen reader hears the word.'),
            prop('tone', "'neutral' | 'good' | 'bad'", 'Whether the change is good. A screen reader hears better or worse.', "'neutral'"),
          ],
        },
        terms: 'delta trend difference percent',
      }),
      core({
        slug: 'badge',
        title: 'Badge',
        summary: 'A short label for a state or a category.',
        usage: ['Name the state in words, because colour alone does not reach every reader.', 'Keep it to one or two words.'],
        example: 'Four states of a run.',
        parts: { Badge: [tone] },
        terms: 'tag label status pill',
      }),
      core({
        slug: 'progress',
        title: 'Progress',
        summary: 'A bar that shows how much of a task is done.',
        usage: ['Name the work in label. It is not visible.', 'Pass null while the amount is not known.', 'Show the amount as text too when it matters.'],
        example: 'Three of five files.',
        parts: {
          Progress: [
            need('label', 'string', 'Names the work.'),
            need('value', 'number | null', 'The amount done, or null when it is not known.'),
            prop('max', 'number', 'The full amount.', '100'),
            prop('getValueLabel', '(value: number, max: number) => string', 'The amount as a screen reader says it.', 'percentage'),
          ],
        },
        terms: 'loading bar',
      }),
      core({
        slug: 'score',
        title: 'Score',
        summary: 'A small rating, as filled dots and a number.',
        usage: ['Put it beside what it rates.', 'For work done toward a total, use Progress.'],
        example: 'Two out of three.',
        parts: { Score: [need('score', 'number', 'The rating.'), prop('max', 'number', 'The highest rating, and the number of dots.', '3')] },
        terms: 'rating',
      }),
      core({
        slug: 'undo-bar',
        title: 'Undo bar',
        summary: 'Says what just happened and offers Undo for ten seconds.',
        usage: [
          'Keep it mounted and set open, so a screen reader hears the message.',
          'It waits while the pointer or focus is on it, or while the page is hidden.',
          'The Undo button leaves the page after a press, so move focus in onUndo when the reader needs it.',
        ],
        example: 'Archive the list, then undo it.',
        parts: {
          UndoBar: [
            need('open', 'boolean', 'Whether it shows.'),
            need('onOpenChange', '(open: boolean) => void', 'Asks to close, after the time or after Undo.'),
            need('message', 'string', 'What happened. A new message restarts the time.'),
            need('onUndo', '() => void', 'Puts it back.'),
            prop('undoLabel', 'string', "The button's text.", "'Undo'"),
            prop('duration', 'number', 'How long it shows, in milliseconds.', '10000'),
          ],
        },
        terms: 'toast snackbar',
      }),
    ],
  },
  {
    label: 'Overlays',
    components: [
      core({
        slug: 'dialog',
        title: 'Dialog',
        summary: 'Asks for one thing before the reader goes on. On phones it is a bottom sheet.',
        usage: [
          'Use it for a task that has to finish or stop before the page goes on.',
          'It must hold a DialogTitle, which names it.',
          'Escape, the close button, and a press outside ask to close it.',
          'A form can wrap the header, body, and footer. Set avoidKeyboard for it.',
        ],
        example: 'Confirms an action that removes something.',
        parts: dialogParts('Dialog'),
        more: { example: 'overlays', title: 'Every overlay', description: 'A dialog, a sheet, and an image viewer.' },
        terms: 'modal popup confirm',
      }),
      core({
        slug: 'image-viewer',
        title: 'Image viewer',
        summary: 'Opens one image at full size.',
        usage: [
          'Use it for a screenshot that the page shows smaller than it is.',
          'Pass the full size in CSS pixels: half the pixels of a 2x screenshot.',
          'On a phone the image keeps its size and pans, so its text stays readable.',
        ],
        example: 'Opens a picture 800 pixels wide.',
        parts: {
          ImageViewer: [
            need('title', 'string', 'The short name of what the image shows.'),
            need('src', 'string', "The image's URL."),
            need('alt', 'string', "The image's alt text."),
            need('width', 'number', 'The full width in CSS pixels.'),
            need('height', 'number', 'The full height in CSS pixels.'),
            prop('trigger', 'ReactNode', 'One button or link that opens the viewer.'),
            prop('open', 'boolean', 'Whether it is open. Set it with onOpenChange.'),
            prop('defaultOpen', 'boolean', 'Whether it starts open.', 'false'),
            prop('onOpenChange', '(open: boolean) => void', 'Asks to open or close.'),
          ],
        },
        terms: 'screenshot lightbox zoom',
      }),
      core({
        slug: 'sheet',
        title: 'Sheet',
        summary: 'A dialog that slides in from an edge, for navigation, filters, or details.',
        usage: [
          'Use side="left" for navigation, and the default right side for details.',
          'It has the same parts and rules as Dialog.',
          'Keep navigation that fits on the page itself.',
        ],
        example: 'Filters for a list.',
        parts: dialogParts('Sheet'),
        terms: 'drawer panel sidebar',
      }),
    ],
  },
  {
    label: 'Layout',
    components: [
      core({
        slug: 'breadcrumbs',
        title: 'Breadcrumbs',
        summary: "The path from the site's home page to this page.",
        usage: ['Put it right above the h1 of every page below the home page.', 'The last item is this page, and is not a link.', 'On a phone, a path of three or more shows only the parent, as a way back.'],
        example: 'Two links, then this page.',
        parts: { Breadcrumbs: [need('items', 'readonly { label, href? }[]', 'The path, from the home page to this page.'), prop('label', 'string', "The navigation's accessible name.", "'Breadcrumb'")] },
        terms: 'path trail back',
      }),
      core({
        slug: 'card',
        title: 'Card',
        summary: 'Groups the content of one subject, with an optional title, actions, and footer.',
        usage: ['Use cards for a few options that a reader compares. Keep running text out of them.', 'CardTitle is an h3. Use asChild for another level.', 'Actions that do not fit beside the title wrap under it.'],
        example: 'One action beside the title.',
        parts: { Card: [], CardHeader: [], CardTitle: [asChild('an h2')], CardActions: [], CardBody: [], CardFooter: [] },
        more: { example: 'structure', title: 'Layout parts together', description: 'Breadcrumbs, a card, tabs, and a figure.' },
        terms: 'panel surface box',
      }),
      core({
        slug: 'surface',
        title: 'Surface',
        summary: 'A plain panel for one piece of content.',
        usage: ['For a title, actions, or a footer, use Card.', 'Do not put a panel inside a panel, or around running text.', 'It draws a section. Use asChild for another element, such as an article.'],
        example: 'One line of status.',
        parts: { Surface: [prop('padding', "'none' | 'compact' | 'default'", 'The room inside the edge.', "'default'"), asChild('an article')] },
        terms: 'panel box container',
      }),
      core({
        slug: 'code-block',
        title: 'Code block',
        summary: 'Shows source code, with colours, a Copy button, and line wrapping.',
        usage: [
          'Use the default for a file, and compact for one command.',
          'To show the result too, use Example.',
          'The colours load on demand. An app that shows no code block downloads none of it.',
          'It colours tsx, ts, jsx, js, json, css, html, yaml, and bash. Any other language stays plain.',
        ],
        example: 'A file, then a command.',
        parts: {
          CodeBlock: [
            need('code', 'string', 'The source. Copy copies it exactly.'),
            prop('language', 'string', 'Colours the code, and shows in the header.', "'text'"),
            prop('title', 'string', 'A file name for the header. It also names the code for a screen reader.'),
            prop('variant', "'default' | 'compact' | 'embedded'", 'compact is for one command. embedded has no frame, for source inside one.', "'default'"),
            prop('copyable', 'boolean', 'Shows Copy.', 'true'),
            prop('lineNumbers', 'boolean', 'Shows line numbers, which Copy leaves out.', 'false'),
            prop('wrap', 'boolean', 'Wraps long lines at the start. The reader can change it, except on a compact block.', 'false'),
            prop('actions', 'ReactNode', 'Your own controls, before Wrap lines and Copy.'),
          ],
        },
        terms: 'snippet syntax highlight source',
      }),
      core({
        slug: 'example',
        title: 'Example',
        summary: 'A live preview above the source that draws it.',
        usage: ['Use it in documentation, to show a component and its code together.', 'Pass the exact source in code.', 'For source without a preview, use CodeBlock.'],
        example: 'A button above its own source.',
        parts: {
          Example: [
            need('code', 'string', 'The source under the preview.'),
            prop('language', 'string', 'As for CodeBlock.', "'text'"),
            prop('caption', 'ReactNode', 'A line below the frame.'),
          ],
        },
        terms: 'preview demo playground',
      }),
      core({
        slug: 'figure',
        title: 'Figure',
        summary: 'A frame for a diagram, a table, or a picture, with a caption.',
        usage: ['Set number when the text around it refers to the figure.', 'Wide content scrolls inside the frame, and a keyboard can reach it.'],
        example: 'A numbered figure.',
        parts: { Figure: [prop('caption', 'ReactNode', 'Says what the figure shows. It also names the frame.'), prop('number', 'number', 'Starts the caption with Figure and this number.')] },
        terms: 'diagram caption image',
      }),
      core({
        slug: 'thread-record',
        title: 'Thread record',
        summary: 'What an agent thread is doing and has done, and the prompts, decisions, and reviews behind it.',
        when: {
          use: ['Show one saved or running thread, so a reader sees its goal, its plan, and its results first, and can then open why.'],
          avoid: ['To steer the thread, or to answer in it. This only reads.', 'For a diagram of agents. Pass your own as graph.'],
        },
        usage: [
          'Pass a version 1 record from the thread-record skill, after its source has checked it against the schema.',
          'Text and links are made safe here again. An address with credentials, a query, a fragment, or another scheme shows no link.',
          'For an update, pass a new record with the same environmentId and threadId. The prompt and the rows that the reader opened stay open.',
          'Only the host knows the freshness. The component subscribes to nothing.',
          'It shows only what the record says. Work that names no known prompt is under Unassigned work.',
          'In a place narrower than 640px, each prompt opens in the list instead of beside it.',
        ],
        example: 'A made-up thread with a revised prompt, a fork, a retry, a vote, and two review rounds.',
        parts: {
          ThreadRecord: [
            need('record', 'ThreadRecordData', 'The record: schema, environmentId, threadId, revision, updatedAt, and entries.'),
            prop('freshness', "'saved' | 'streamed' | 'stale' | 'partial'", 'How current and complete the record is. stale and partial add a warning.', "'saved'"),
            prop('label', 'string', "Names the section. The heading is the thread's goal.", "'Thread record'"),
            prop('headingLevel', '2 | 3', 'The level of the heading.', '2'),
            prop('graph', 'ReactNode', 'Your own graph of the thread, between the summary and the prompts.'),
          ],
        },
        more: { example: 'thread-updates', title: 'Updates and freshness', description: 'Open a few rows, then receive updates. What you opened stays.' },
        terms: 'agent history prompts plan timeline council review log',
      }),
      core({
        slug: 'kbd',
        title: 'Keyboard key',
        summary: 'One key of the keyboard, in running text.',
        usage: ['Use one for each key of a shortcut.', 'For code or the name of a button, use plain text or code.'],
        example: 'A shortcut of two keys.',
        parts: { Kbd: [] },
        terms: 'shortcut hotkey',
      }),
      core({
        slug: 'table',
        title: 'Table',
        summary: 'A native table that scrolls inside its own place.',
        usage: ['Use it to compare several records by the same columns.', 'Give each column header scope="col", and each row header scope="row".', 'In a narrow place a table scrolls sideways. With stack, and each column\'s name in data-label on its cells, the rows stack instead.'],
        example: 'Two runs and their results.',
        parts: { Table: [need('label', 'string', 'Names the region that scrolls.'), prop('stack', 'boolean', 'Stacks each row in a place of 36rem or less. Each td needs its column\'s name in data-label, and each part its table role.', 'false')] },
        terms: 'grid data rows columns',
      }),
      core({
        slug: 'data-table',
        title: 'Data table',
        summary: 'Records that people find, sort, page through, open, and act on.',
        usage: [
          'Use it when the reader sorts records or opens one. For a few fixed rows, use Table.',
          'To scroll the rows in place, put it in a column flex box with a height, and set min-height: 0 on each flex parent between that box and the page frame. In any other place, at 800px or less, and with less than 20rem of room, the page scrolls instead. A Card around the table needs the rules in the API.',
          'A sort orders the rows inside each group. Set keepsGroups on the column that orders the groups themselves.',
          'Give it pageSize for records that people look up, and onLoadMore for a list by time. When a server sorts, filters, and cuts the pages, set manual.',
          'In a place of 36rem or less, each row stacks and a list of the sorts takes the place of the column names.',
          'With onRowOpen, a press anywhere on a row opens it. Other controls in the row keep their own press.',
          'Set loading for the first rows and for each load after that. An error keeps the rows and offers another try.',
        ],
        example: 'Runs by day. Sort by a column, or open a run.',
        parts: {
          DataTable: [
            need('label', 'string', 'Names the region that scrolls.'),
            need('columns', 'DataTableColumn<T>[]', 'Each column: id, header, and cell(row). Optional: sortValue(row), descendingFirst, keepsGroups, numeric, rowHeader, headerHidden, and width.'),
            need('data', 'T[]', 'The rows, in the order to show before a sort.'),
            need('getRowId', '(row: T) => string', 'A stable id for a row.'),
            prop('sort', "{ id: string, direction: 'ascending' | 'descending' } | null", 'The sorted column. Set it with onSortChange. null keeps the order of data.'),
            prop('defaultSort', "{ id: string, direction: 'ascending' | 'descending' } | null", 'The sort at the start.', 'null'),
            prop('onSortChange', '(sort: DataTableSort | null) => void', 'Runs with the new sort. Presses on one column go to its first direction, the other one, and null.'),
            prop('groupBy', '(row: T) => { id: string, label: string }', 'Puts rows under group headings.'),
            prop('selectedId', 'string | null', 'The id of the open row.'),
            prop('onRowOpen', '(row: T) => void', 'Makes each row one target that opens it. The cell that names the row becomes a button, so it can hold no control.'),
            prop('rowActions', '{ items: (row: T) => OverflowMenuItem[], label: (row: T) => string, onSelect: (id: string, row: T) => void }', 'Puts a menu at the end of each row that has items, in a column named Actions.'),
            prop('filter', 'string', 'Shows only the rows whose filterText has every word of it. Draw the field yourself, such as a SearchField.', "''"),
            prop('filterText', '(row: T) => string', 'The text that filter looks in.'),
            prop('pageSize', 'number', 'Shows this many rows at a time, with Previous and Next.'),
            prop('page', 'number', 'The page that shows, from 1. Set it with onPageChange.'),
            prop('defaultPage', 'number', 'The page at the start.', '1'),
            prop('onPageChange', '(page: number) => void', 'Runs with the new page. A new sort or filter goes to page 1.'),
            prop('onLoadMore', '() => void', 'Loads the next part. Load more shows until data has total rows. The table then shows data in its own order.'),
            prop('loadOnScroll', 'boolean', 'Also loads the next part near the last row.', 'false'),
            prop('total', 'number', 'How many rows there are in all, when data is a part of them.'),
            prop('manual', 'boolean', 'data is already sorted, filtered, and cut to the page. The table only reports what the reader asks for.', 'false'),
            prop('loading', 'boolean', 'Rows are on their way.', 'false'),
            prop('error', 'ReactNode', 'What went wrong with the last load. The rows stay, with a Try again button.'),
            prop('onRetry', '() => void', 'Loads again after an error.', 'onLoadMore'),
            prop('empty', 'ReactNode', 'What to show in place of the rows when data is empty.'),
            prop('noMatches', 'ReactNode', 'What to show in place of the rows when filter leaves none.', "'No matches'"),
          ],
        },
        more: { example: 'records', title: 'Find, page, and load more', description: 'Records with a filter, pages, and a menu, and the same list in parts, whose first load fails.' },
        terms: 'grid data rows columns sort group sticky tanstack filter search pagination pages load more infinite actions',
      }),
      core({
        slug: 'app-header',
        title: 'App header',
        summary: "The header of a small app: a skip link, the app's name, and its pages.",
        usage: [
          'Put the page after it in a main whose id is main, so the skip link reaches it.',
          'Give it six pages at most. On a phone they move under the name, and scroll sideways when they do not fit.',
          'For a project site, use Site header.',
        ],
        example: 'Three pages. Tab into it to see the skip link.',
        parts: {
          AppHeader: [
            need('brand', 'ReactNode', "The app's name."),
            prop('brandHref', 'string', 'Where the name links to.', "'/'"),
            need('links', 'readonly { label, href, current? }[]', 'The pages. Set current on the one that is open.'),
            prop('navLabel', 'string', 'Names the navigation.', "'Primary'"),
            prop('mainId', 'string', "The id of the page's main element.", "'main'"),
          ],
        },
        terms: 'shell frame navigation bar',
      }),
      core({
        slug: 'section-header',
        title: 'Section header',
        summary: 'The title of a page or a section, with its status, one line of context, and its controls.',
        usage: ['Use level 1 once on a page.', 'Give it an id, and name the section by it with aria-labelledby.', 'Put a StatusLine inside for the state of what follows.'],
        example: 'A section with a status and one action.',
        parts: {
          SectionHeader: [
            need('title', 'ReactNode', 'The heading.'),
            prop('level', '1 | 2', 'The level of the heading.', '2'),
            prop('id', 'string', 'The id of the heading.'),
            prop('actions', 'ReactNode', "Controls at the end of the title's row."),
            prop('meta', 'ReactNode', 'One muted line of context.'),
            prop('children', 'ReactNode', 'What goes between the title and meta.'),
          ],
        },
        terms: 'heading title page',
      }),
      core({
        slug: 'tabs',
        title: 'Tabs',
        summary: 'Switches between related views in one place.',
        usage: ['Use tabs for views that replace each other. When the reader needs both, show both.', 'The arrow keys move between tabs, and Home and End go to the first and last.', 'A list that does not fit scrolls sideways, fades the edges that hide tabs, and keeps the selected tab in view.'],
        example: 'Open and finished tasks.',
        parts: {
          Tabs: [
            prop('value', 'string', 'The selected tab. Set it with onValueChange.'),
            prop('defaultValue', 'string', 'The tab selected at the start.'),
            prop('onValueChange', '(value: string) => void', 'Runs with the new value.'),
            prop('activationMode', "'automatic' | 'manual'", 'Whether an arrow key also selects the tab it reaches. With manual, Enter or Space does.', "'automatic'"),
            prop('orientation', "'horizontal' | 'vertical'", 'The arrow keys that move between tabs. It changes no layout.', "'horizontal'"),
            asChild('a section'),
          ],
          TabsList: [
            need('label', 'string', 'Names the list of tabs.'),
            prop('size', "'sm' | 'md'", 'The tab height. Use sm in an app screen.', "'md'"),
            prop('loop', 'boolean', 'Whether the arrow keys go from the last tab to the first.', 'true'),
            asChild('a header'),
          ],
          TabsTrigger: [need('value', 'string', 'The view it shows.'), asChild('a button')],
          TabsContent: [
            need('value', 'string', 'The tab that shows it.'),
            prop('forceMount', 'boolean', 'Keeps its content drawn while another tab is open. Hide it yourself.', 'false'),
            asChild('a section'),
          ],
        },
        terms: 'panel switcher',
      }),
    ],
  },
  {
    label: 'Tasks',
    components: [
      core({
        slug: 'action-task-row',
        title: 'Action task row',
        summary: 'A task row with a menu, and swipes on a touch screen.',
        usage: [
          'The menu always lists every action, because some readers cannot find or use a swipe.',
          'A left swipe shows up to two buttons, and runs nothing. A full right swipe runs its action.',
          'Give the right swipe only an action that can be undone, and show an UndoBar.',
          'A long press, a right click, Shift+F10, or the Menu key opens the menu.',
          'A swipe that starts at the edge of the screen stays with the browser.',
        ],
        example: 'On a touch screen, swipe right to complete and left for Archive. Anywhere else, use the menu or a right click.',
        parts: {
          ActionTaskRow: [
            ...taskRowProps,
            need('items', "readonly { id, label, icon?, tone?: 'danger', disabled? }[]", 'Every action on the task.'),
            need('onAction', '(id: string) => void', 'Runs for a menu item, a swipe button, or a full right swipe.'),
            prop('menuLabel', 'string', "The menu button's name. The default is More actions for, and the title.", '`More actions for ${title}`'),
            prop('swipeActions', 'readonly string[]', 'The ids that a left swipe shows as buttons, two at most.', '[]'),
            prop('swipeRightAction', 'string', 'The id that a full right swipe runs. A danger item never runs this way.'),
          ],
        },
        terms: 'swipe gesture context menu row actions',
      }),
      core({
        slug: 'quick-entry',
        title: 'Quick entry',
        summary: 'Adds one item after another, and keeps the phone keyboard open.',
        usage: [
          'Enter and Add clear the field first, then call onAdd with the trimmed text.',
          'busy shows a spinner and blocks nothing, so the reader can add the next item.',
          'When a save fails, keep the item in the list with a note. Do not put it back in the field.',
        ],
        example: 'Add two items without leaving the field.',
        parts: {
          QuickEntry: [
            need('label', 'string', 'Names the field.'),
            need('onAdd', '(text: string) => void', 'Receives the trimmed text, after the field has cleared.'),
            prop('value', 'string', 'The text. Set it with onValueChange.'),
            prop('defaultValue', 'string', 'The text at the start.', "''"),
            prop('onValueChange', '(value: string) => void', 'Runs as the reader types, and when the field clears.'),
            prop('placeholder', 'string', 'A hint in the empty field.'),
            prop('addLabel', 'string', "The button's text.", "'Add'"),
            prop('busy', 'boolean', 'Shows a spinner on Add.', 'false'),
            prop('inputRef', 'Ref<HTMLInputElement>', 'The field.'),
            prop('inputProps', "Omit<ComponentProps<'input'>, …>", 'Other native props for the field, such as maxLength.'),
            prop('children', 'ReactNode', 'Options under the field, such as a ChipGroup.'),
          ],
        },
        terms: 'composer add new',
      }),
      core({
        slug: 'stat-card',
        title: 'Stat card',
        summary: 'A headline count, how it moved, and its shape over time.',
        when: {
          use: [
            'The row of headline numbers at the top of a dashboard, such as spend, tokens, latency, and error rate.',
            'One number, how it changed against the period before, and a small chart under it.',
            'A card that opens the detail. Pass href or onClick, and the whole card is the target.',
          ],
          avoid: [
            'A chart that needs axes and a full tooltip. Put a LineChart in a card of its own.',
            'Many numbers to compare. A DataTable reads better than a wall of cards.',
          ],
        },
        usage: ['Put the cards inside StatCards.', 'Set change to a Change with the percentage change, and say in context what it is against, such as vs prior 7d. When the prior value is zero, give the plain difference.', 'Keep context to one short line. Longer detail belongs in what the card opens.', 'Pass sparkline for the figure by day. With labels, a pointer or a finger reads each day, on every card in the StatCards with the same labels.', 'A keyboard and a screen reader cannot read those values. Put a chart or a table with the same numbers on the page.', 'Say what is good or bad in words too, not only with colour.'],
        example: 'Point at a day to read it on both cards. The second has two days with no data, and a measured zero. The third is a link.',
        parts: {
          StatCards: [],
          StatCard: [
            need('label', 'string', 'What the number counts.'),
            need('value', 'ReactNode', 'The count.'),
            prop('unit', 'string', 'A word after the count.'),
            prop('change', 'ReactNode', 'A Change, before the context.'),
            prop('context', 'ReactNode', 'One short line that says what the number means.'),
            prop('sparkline', '{ values, label, kind?, labels?, formatValue? }', 'The figure by period, at the foot of the card. label does not show, so name the period in context or above the cards. labels are the dates that a pointer reads.'),
            prop('icon', 'ReactNode', 'An icon before the label.'),
            prop('href', 'string', 'Draws a link.'),
            prop('onClick', 'MouseEventHandler', 'Draws a button.'),
            prop('current', 'boolean', 'Marks the page that a link opens, or the filter that a button has on.', 'false'),
            prop('asChild', 'boolean', "Draws the single empty child, such as a router's link, as the card.", 'false'),
            prop('children', 'ReactElement', 'The child for asChild.'),
            prop('ref', 'Ref<HTMLElement>', 'The card.'),
          ],
        },
        more: { example: 'stat-cards', title: 'Links and filters', description: 'A link to a page, a filter that stays on, and a plain count.' },
        terms: 'metric kpi number count tile trend dashboard',
      }),
      core({
        slug: 'sparkline',
        title: 'Sparkline',
        summary: 'The drawing of a small trend, and nothing else.',
        usage: [
          'Use kind bar for a count, and the line for a rate or a level.',
          'Pass null for a period with no data. The trend breaks there, and the name says how many are missing.',
          'For a headline figure use a stat card, which draws one from its sparkline and shows each value under a pointer.',
          'It shows no text. label is its name for a screen reader, so say what it covers there and near it on the page.',
        ],
        example: 'A line with a day that has no data, and bars with a measured zero.',
        parts: {
          Sparkline: [
            need('values', 'readonly (number | null)[]', 'One value for each period, oldest first. null is a gap. 0 is a value.'),
            need('label', 'string', 'Names the drawing. It does not show.'),
            prop('kind', "'line' | 'bar'", 'bar is for a count of zero or more.', "'line'"),
            prop('marked', 'number', 'The place in values to mark: a dot on a line, or the one bar that keeps its colour.'),
          ],
        },
        terms: 'trend chart graph dashboard',
      }),
      core({
        slug: 'coverage-strip',
        title: 'Coverage strip',
        summary: 'Which periods sent their data, one bar for each.',
        usage: [
          'Pass true when the data came, false when it is missing, and null when none was due.',
          'Say what a full bar, a short bar, and a blank mean once, near the strips.',
          'It names no period. List the missing ones as text, or open them from the row.',
        ],
        example: 'One day before the first report, and two missing days.',
        parts: {
          CoverageStrip: [
            need('values', 'readonly (boolean | null)[]', 'One value for each period, oldest first. false is missing. null was not due.'),
            need('label', 'string', 'What the strip covers. A screen reader hears it with the counts.'),
          ],
        },
        terms: 'uptime status health gaps missing days dashboard',
      }),
      core({
        slug: 'bar-list',
        title: 'Bar list',
        summary: 'Named amounts on one scale, which can filter what is beside them.',
        usage: [
          'Use it for a breakdown, such as requests by workshop. For parts of each row, use a horizontal stacked bar chart.',
          'Set onValueChange to make each row a filter, and give total a row that clears it.',
          'Pass null for an item with no data, so it does not read as zero.',
        ],
        example: 'Select a workshop. One has no data, and one has a measured zero.',
        parts: {
          BarList: [
            need('label', 'string', 'Names the list.'),
            need('items', 'readonly BarListItem<T>[]', 'The rows: value, label, and amount. A null amount is no data. 0 is a value.'),
            prop('total', 'BarListItem<T>', 'A first row for the whole. It has no bar.'),
            prop('formatValue', '(amount: number) => string', 'Writes each amount.', 'String'),
            prop('emptyLabel', 'string', 'What a row without data says.', "'No data'"),
            prop('value', 'T', 'The row that is on.'),
            prop('onValueChange', '(value: T) => void', 'Makes each row a button, and gets its value.'),
          ],
        },
        terms: 'breakdown ranking filter bars leaderboard dashboard',
      }),
      chart({
        slug: 'line-chart',
        title: 'Line chart',
        summary: 'A trend over a few periods, with up to three lines.',
        usage: [
          'Load charts.css after styles.css.',
          'Pass null for a period with no data. The line breaks there, and View data shows a dash.',
          'The plot takes focus. The left and right arrow keys move between periods, a screen reader hears the values, and Escape closes the tooltip.',
          'One line has a fill that fades to zero. Two or more have a mark at their latest value, and a key names them with those values.',
          'View data swaps the plot for a table of every value. Put the chart on a card.',
          'Without JavaScript, the page shows the table.',
        ],
        example: 'One gap in week 7, and a measured zero in week 8.',
        parts: { LineChart: [...chartProps, prop('categoryLabel', 'string', 'Names the first column of View data.', "'Period'")] },
        terms: 'graph trend d3 dashboard analytics',
      }),
      chart({
        slug: 'stacked-bar-chart',
        title: 'Stacked bar chart',
        summary: 'The parts of a whole, for each period or each item, with up to three parts.',
        usage: [
          'Use vertical bars for periods. Use horizontal bars for items, which show their totals.',
          'View data adds a Total column. A total that lacks a part says partial, and a row with no values says no data.',
          'It takes focus as a line chart does. With horizontal bars, the up and down arrow keys move between rows. It needs charts.css too.',
        ],
        example: 'Open and closed requests, with a total for each workshop.',
        parts: {
          StackedBarChart: [
            ...chartProps,
            prop('orientation', "'vertical' | 'horizontal'", 'A column for each period, or a row for each item.', "'vertical'"),
            prop('categoryLabel', 'string', 'Names the first column of View data. The default is Period, or Item when the bars are horizontal.', "orientation === 'vertical' ? 'Period' : 'Item'"),
          ],
        },
        terms: 'graph bars columns d3 dashboard analytics',
      }),
      chart({
        slug: 'flow-diagram',
        title: 'Flow diagram',
        summary: 'How much goes from one stage to the next, as ribbons between columns of nodes.',
        when: {
          use: ['An amount that splits and joins again, such as loans from a workshop, to a tool, to a result.', 'Two to four stages. On a phone, three have room for their names.'],
          avoid: ['One split of one whole. A BarList is easier to compare.', 'A change over time. Use a LineChart.'],
        },
        usage: [
          'Load charts.css after styles.css. Put the diagram on a card.',
          'Give each node an id that no other node has, also in another column. A link goes to a node in the next column.',
          'Pass null for a link with no data. The diagram does not draw it, and the totals it belongs to say partial. A link of 0 has no ribbon, and View data shows 0.',
          'On a phone, give formatValue a short form for large numbers, such as 12.4M.',
          'A bar is as tall as the larger side of its node. When what comes in and what goes out differ, the tooltip gives both.',
          'It takes focus once. The left and right arrow keys follow the flow from node to link to node, the up and down arrow keys move between nodes or links, and Escape closes the tooltip.',
          'View data swaps the drawing for a table of every link and total. Without JavaScript, the page shows the table.',
        ],
        example: 'Late loans have a colour of their own. More come from the drills and saws than from the lathes.',
        parts: {
          FlowDiagram: [
            ...chartProps.filter(({ name }) => name !== 'data' && name !== 'series').map(item => item.name === 'formatValue' ? prop(item.name, item.type, 'Writes a value over a node, in the tooltip, and in View data. The default keeps two decimals.', item.default) : item.name === 'note' ? prop(item.name, item.type, 'A sentence under the diagram, such as why a value is missing.') : item),
            need('columns', 'readonly { label: string, nodes: readonly { id: string, label: string, slot?: 1 | 2 | 3 }[] }[]', 'The stages, in order. Nodes keep the order they have here. slot sets the colour of a node and of the ribbons at its side, and is 1 by default.'),
            need('links', 'readonly { source: string, target: string, value: number | null }[]', 'One for each pair of nodes. null is no data. 0 is a value. A negative value, an unknown id, or the same pair twice throws.'),
          ],
        },
        more: { example: 'flows', title: 'One very large link and many tiny ones', description: 'Every node keeps room for its name, so the diagram grows taller. A small link has a line you can still see and press.' },
        terms: 'sankey graph alluvial ribbon d3 dashboard analytics tokens',
      }),
      chart({
        slug: 'gauge',
        title: 'Gauge',
        summary: 'One measured number against its limit.',
        when: {
          use: ['A level that has a real limit, such as shelf space used.', 'A few of them side by side, one on each card.'],
          avoid: ['A task that moves to its end. Use Progress.', 'A number without a limit, or a trend. Use a StatCard.'],
        },
        usage: [
          'It needs charts.css. It works on a server and takes no focus, because the number and the limit are text.',
          'Pass null for no data. The gauge says No data and has a dotted arc. A measured 0 has a mark at the start.',
          'A value past an end keeps its number. The arc stops there with a line across its end, and the text says above or below.',
          'It has no good or bad colours. Say what a value means in your own words beside it.',
        ],
        example: 'Shelves in use, of all there are.',
        parts: {
          Gauge: [
            need('label', 'string', 'Names what is measured.'),
            need('value', 'number | null | undefined', 'The measured number. null, or anything that is not a finite number, is no data. 0 is a value.'),
            need('max', 'number', 'The limit. When it is the same as min, such as 0, the arc stays empty. One below min throws.'),
            prop('min', 'number', 'Where the arc starts. When it is not 0, the text gives both ends.', '0'),
            prop('formatValue', '(value: number) => string', 'Writes the value and the ends, such as 40 GB. The default keeps two decimals.', 'defaultFormat'),
          ],
        },
        more: { example: 'gauges', title: 'Every state', description: 'In range, a measured zero, no data, past the limit, a range that starts above zero, a limit of zero, and long numbers.' },
        terms: 'meter dial radial vitals limit quota dashboard analytics',
      }),
      core({
        slug: 'task-row',
        title: 'Task row',
        summary: 'One task: a check, an edit button, and an optional action, as separate targets.',
        usage: [
          'Put it in a TaskList, which is a named list.',
          'Keep a finished task in place, struck through. Your app decides when it leaves.',
          'Show a save that failed in note, with Retry.',
          'For swipes and a menu, use ActionTaskRow.',
        ],
        example: 'The circle finishes the task. The rest of the row opens it.',
        parts: {
          TaskList: [need('label', 'string', 'Names the list, such as Today.')],
          TaskRow: [...taskRowProps, prop('actions', 'ReactNode', 'One control at the end of the row, such as an OverflowMenu.')],
        },
        terms: 'todo item list checklist',
      }),
    ],
  },
  {
    label: 'Project sites',
    components: [
      site({
        slug: 'appearance-picker',
        title: 'Appearance picker',
        summary: 'Picks System, Light, or Dark for every site in the family.',
        usage: [
          'Give it the choice from useSiteAppearance, which saves it and sets data-theme on the page.',
          'Serve siteThemeBootScript in the head, so the page never flashes the wrong theme.',
          'SiteHeader draws one for you.',
        ],
        example: 'This one changes the page you are on.',
        parts: {
          SiteAppearancePicker: [
            need('value', "'system' | 'light' | 'dark'", 'The choice.'),
            prop('label', 'string', 'Names the group.', "'Color theme'"),
            prop('onValueChange', '(value: SiteAppearanceChoice) => void', 'Runs with the new choice.'),
            prop('size', "'sm' | 'md' | 'lg'", 'The control height.', "'lg'"),
            disabled,
          ],
        },
        terms: 'dark light theme mode',
      }),
      site({
        slug: 'capture',
        title: 'Terminal capture',
        summary: 'What a command prints, with a tab for each capture and a full-size view.',
        usage: [
          'html goes into the page as it is. Pass only markup that is checked in with your site, never text from a reader or a network.',
          'A link to #frame-list opens the list tab, on load and later.',
          'It fits the panel while its text stays readable. A narrower screen scrolls it, and Full size shows all of it.',
          'Without JavaScript every capture shows, under its label.',
          'Set --site-capture-bg, --t-bg, --t-fg, --t-dim, and --t0 to --t15 on :root to change the palette.',
        ],
        example: 'Two commands of a tool that does not exist.',
        parts: {
          Capture: [
            need('items', 'readonly { id, label, html, command? }[]', 'The captures. html is trusted markup with one root element, such as a pre with the class term.'),
            need('label', 'string', 'Names the tabs.'),
            prop('idPrefix', 'string', "Comes before each item's id in the page.", "'frame-'"),
            prop('value', 'string', 'The id of the capture that shows. Set it with onValueChange.'),
            prop('defaultValue', 'string', 'The id at the start. Without it the first capture shows.'),
            prop('onValueChange', '(value: string) => void', 'Runs with the new id, also when a link opens a capture.'),
            prop('renderCaption', '(item: CaptureItem) => ReactNode', 'Text below the command.'),
          ],
        },
        terms: 'terminal screenshot ansi output cli',
      }),
      site({
        slug: 'command-list',
        title: 'Command list',
        summary: 'A table of commands and what they do, with a Copy button for each.',
        usage: ['Use it for the commands of one tool.', 'For one command, use a compact CodeBlock.', 'On a phone each description goes under its command.'],
        example: 'Two commands of this repository.',
        parts: {
          CommandList: [
            need('items', 'readonly { command, description? }[]', 'The commands.'),
            prop('copyable', 'boolean', 'Shows Copy on each row.', 'true'),
            prop('commandHeader', 'string', 'The first column header.', "'Command'"),
            prop('descriptionHeader', 'string', 'The second column header.', "'What it does'"),
            prop('renderCommand', '(item: CommandItem) => ReactNode', 'Draws the command in place of code, such as a Kbd for a key.'),
          ],
        },
        terms: 'cli shell table',
      }),
      site({
        slug: 'prose',
        title: 'Prose',
        summary: 'Sets the type of native headings, paragraphs, and lists.',
        usage: ['Put it around an article or a page that people read. Set asChild to make it your main element.', 'Components inside it keep their own type.'],
        example: 'A heading, a paragraph, and a list.',
        parts: { Prose: [asChild('main')] },
        terms: 'typography article text',
      }),
      site({
        slug: 'site-header',
        title: 'Site header',
        summary: "The family's header: a menu of every project, the site's links, and the appearance picker.",
        usage: [
          'Pass the id of your site in project. The menu marks it as current.',
          'The menu loads the shared list of projects, and keeps its own copy when that fails or is out of date.',
          'Pass six links at most. Three or more take their own row on a phone.',
          'Your own children replace the appearance picker.',
        ],
        example: 'The menu at the start opens the other sites.',
        parts: {
          SiteHeader: [
            need('project', 'string', "This site's id in the project list."),
            prop('links', 'readonly { label, href, current? }[]', "The site's links.", '[]'),
            prop('projectsUrl', 'string | null', 'Where the shared list is. null keeps the built-in list and requests nothing.', 'SITE_PROJECTS_URL'),
            prop('children', 'ReactNode', 'Replaces the appearance picker.'),
          ],
        },
        terms: 'navbar topbar project switcher',
      }),
      site({
        slug: 'site-nav',
        title: 'Site navigation',
        summary: "A column of the site's pages, or of a long page's sections. On phones it is a drawer.",
        usage: [
          'Set current on the page that is open. A #id link is marked as the reader scrolls to it.',
          'When it holds the pages of a site, put the sections of the open page in contents. The example page under Page classes has both.',
          'Set find for a long list. It filters the rows, and / focuses it.',
          'Without JavaScript the rows open in place on a phone, and Find is not there.',
          'The reader can turn the / key off, and every site in the family keeps that choice.',
          'Set destinationRef to your page heading, so focus goes there after the reader picks a page in the drawer.',
        ],
        example: 'A small one, inside the page.',
        parts: {
          SiteNav: [
            need('label', 'string', 'Names the navigation, and titles its drawer.'),
            need('groups', 'readonly { label?, items: { label, href, current?, code?, terms? }[] }[]', 'The rows. terms adds words that Find matches.'),
            prop('contents', 'readonly { label?, items }[]', "The open page's sections, as #id links. They are the On this page list beside main in fg-site-docs, and come first in the drawer.", '[]'),
            prop('find', '{ label, noun? }', 'Adds the Find field. noun is what a row is, for the empty state.'),
            prop('destinationRef', 'RefObject<HTMLElement | null>', 'What takes focus after the reader picks a page in the drawer.'),
          ],
        },
        terms: 'sidebar rail menu drawer',
      }),
      site({
        slug: 'skip-link',
        title: 'Skip link',
        summary: 'The first link on a page. It takes the keyboard past the header and the navigation.',
        usage: ['Make it the first thing on the page that takes focus.', 'It moves focus and the page to the start of main, and leaves the address alone, so it works with a hash router.', 'Set scroll-padding-top on html to the height of a sticky header, so main starts below it.'],
        example: 'It shows only while it has focus.',
        parts: { SkipLink: [prop('targetId', 'string', "The id of the page's main element.", "'main'")] },
        terms: 'accessibility bypass',
      }),
      site({
        slug: 'steps',
        title: 'Steps',
        summary: 'A numbered list of steps that the reader follows in order.',
        usage: ['Start each li with an h3 that says what to do.', 'Put it inside Prose, which sets its type.'],
        example: 'Two steps of a setup.',
        parts: { Steps: [] },
        terms: 'tutorial guide ordered list',
      }),
    ],
  },
]

/** The classes in site.css for a page's own elements. A test checks that the stylesheet has each one. */
export const pageClasses: readonly { name: string, element: string, description: string }[] = [
  { name: 'fg-site-docs', element: 'The element around the page', description: 'Places the header, SiteNav, main, and the footer. Inside it, native headings, paragraphs, links, code, and kbd take the type and colours of the design system, and in-page links glide.' },
  { name: 'fg-site-frame', element: 'Any block', description: 'A centred frame on a page without fg-site-docs. Set --site-frame and --site-gutter to change it.' },
  { name: 'fg-site-frame--wide', element: 'A frame, or SiteHeader', description: 'Makes the frame --page-wide.' },
  { name: 'fg-site-hero', element: 'The first section', description: 'A large h1, then two columns at 1024px and above. Any other child takes the full width below them.' },
  { name: 'fg-site-hero__lede', element: 'A child of the hero', description: 'The first column: what the tool is.' },
  { name: 'fg-site-hero__aside', element: 'A child of the hero', description: 'The second column: how to install it, and its facts.' },
  { name: 'fg-site-meta', element: 'A paragraph', description: 'A small, muted label or note.' },
  { name: 'fg-site-facts', element: 'A dl with a div for each pair', description: 'Short labels and values in a row. A link gets a 44px target on a phone.' },
  { name: 'fg-site-definitions', element: 'A dl with dt and dd', description: 'Terms and short meanings in two columns, and in one on a phone. A flag never breaks.' },
  { name: 'fg-site-legend', element: 'A dl with a div for each pair', description: 'What a capture shows. Set --site-legend-column for the least width of a column.' },
  { name: 'fg-site-steps__result', element: 'The last paragraph in Steps', description: 'Marks what the reader has at the end.' },
  { name: 'fg-site-footer', element: 'The footer', description: 'A link at the start and a nav at the end.' },
  { name: 'fg-site-sr-only', element: 'A span', description: 'Text for a screen reader only.' },
]

export const componentDocs: readonly ComponentDoc[] = componentGroups.flatMap(group => group.components)
export const findComponentDoc = (slug: string): ComponentDoc | undefined => componentDocs.find(doc => doc.slug === slug)
