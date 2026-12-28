import { Capture } from '@filipgutica/react-ui/site'

const list = `<pre class="term"><span class="tf-dim">BRANCH            STATE</span>
<span class="tf6">main</span>              <span class="tf2">clean</span>
feat/retry-queue  <span class="tf3">changed</span></pre>`

const clean = `<pre class="term"><span class="tbold">Nothing to remove</span></pre>`

export default function CaptureDemo() {
  return (
    <Capture
      label="Commands"
      items={[
        { id: 'list', label: 'List', command: 'demo list', html: list },
        { id: 'clean', label: 'Clean', command: 'demo clean', html: clean },
      ]}
      renderCaption={({ id }) => <p>{id === 'list' ? 'Each row is one worktree.' : 'No branch is merged yet.'}</p>}
    />
  )
}
