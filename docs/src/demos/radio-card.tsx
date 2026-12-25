import { RadioCard, RadioCardGroup } from '@filipgutica/react-ui'

export default function RadioCardDemo() {
  return (
    <RadioCardGroup aria-label="Plan" defaultValue="solo">
      <RadioCard value="solo"><strong>Solo</strong><span>One person</span></RadioCard>
      <RadioCard value="team"><strong>Team</strong><span>Up to ten people</span></RadioCard>
    </RadioCardGroup>
  )
}
