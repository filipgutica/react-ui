import { Checkbox, RadioCard, RadioCardGroup, SegmentedControl, Slider, Switch, ToggleButton } from '@filipgutica/react-ui'

export default function Choices() {
  return (
    <>
      <div className="row">
        <Checkbox defaultChecked>Email me updates</Checkbox>
        <Checkbox round>Round</Checkbox>
        <Checkbox disabled>Not available</Checkbox>
      </div>
      <Switch label="Reminders" description="One notice when a task is due" defaultChecked />
      <SegmentedControl label="View" defaultValue="list" items={[{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'map', label: 'Map' }]} />
      <RadioCardGroup aria-label="Plan" defaultValue="solo">
        <RadioCard value="solo"><strong>Solo</strong><span>One person</span></RadioCard>
        <RadioCard value="team"><strong>Team</strong><span>Up to ten people</span></RadioCard>
      </RadioCardGroup>
      <ToggleButton description="Hides finished tasks">Focus mode</ToggleButton>
      <Slider label="Volume" defaultValue={40} />
    </>
  )
}
