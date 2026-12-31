import { Change } from '@filipgutica/react-ui'

export default function ChangeDemo() {
  return (
    <p>
      <Change direction="down" tone="good">6.1%</Change>{' '}
      <Change direction="up" tone="bad">12.3%</Change>{' '}
      <Change direction="up">1.2M</Change>
    </p>
  )
}
