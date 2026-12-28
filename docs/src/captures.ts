import type { CaptureItem } from '@filipgutica/react-ui/site'

const screen = (label: string, lines: readonly string[]): string => `<pre class="term" role="img" aria-label="${label}">${lines.join('\n')}\n</pre>`

/** What a converter from terminal output to markup writes, for a tool that does not exist. */
export const captures: readonly CaptureItem[] = [
  {
    id: 'list',
    label: 'List',
    command: 'demo list',
    html: screen('Three worktrees with their age and path.', [
      '<span class="tf-dim">BRANCH            AGE   STATE     PATH</span>',
      '<span class="tf6">main</span>              2d    <span class="tf2">clean</span>     ~/code/demo-api',
      'feat/retry-queue  3h    <span class="tf3">changed</span>   ~/code/demo-api-retry-queue',
      'fix/timeouts      5w    <span class="tf1">merged</span>    ~/code/demo-api-timeouts',
    ]),
  },
  {
    id: 'clean',
    label: 'Clean',
    command: 'demo clean --dry-run',
    html: screen('One worktree that can go.', [
      '<span class="tbold">Would remove 1 worktree</span>',
      '',
      '  <span class="tf1">-</span> fix/timeouts      ~/code/demo-api-timeouts',
      '',
      '<span class="tf-dim">Nothing changed. Run it again without --dry-run.</span>',
    ]),
  },
  {
    id: 'pick',
    label: 'Pick',
    html: screen('A picker with the second row selected.', [
      '<span class="tf4">?</span> Open a worktree <span class="tf-dim">(type to filter)</span>',
      '    main',
      '<span class="tb4 tf15">  &gt; feat/retry-queue                              </span>',
      '    fix/timeouts',
    ]),
  },
]
