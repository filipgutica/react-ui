import { Button, OverflowMenu } from '@filipgutica/react-ui'

const Plus = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>

export default function Buttons() {
  return (
    <>
      <div className="row">
        <Button>Save</Button>
        <Button variant="secondary">Preview</Button>
        <Button variant="ghost">Skip</Button>
        <Button variant="danger">Delete</Button>
        <Button variant="text">Learn more</Button>
      </div>
      <div className="row">
        <Button size="sm">Small</Button>
        <Button size="lg">Large</Button>
        <Button loading>Saving</Button>
        <Button disabled>Disabled</Button>
        <Button iconOnly aria-label="Add"><Plus /></Button>
        <Button iconOnly variant="ghost" aria-label="Add quietly"><Plus /></Button>
        <OverflowMenu label="More actions" items={[{ id: 'copy', label: 'Copy' }, { id: 'delete', label: 'Delete', tone: 'danger' }]} onSelect={() => {}} />
      </div>
    </>
  )
}
