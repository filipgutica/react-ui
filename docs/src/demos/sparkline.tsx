import { Sparkline } from '@filipgutica/react-ui'

export default function SparklineDemo() {
  return (
    <>
      <Sparkline label="Closed, 1 to 7 March" values={[4, 3, null, 2, 3, 4, 5]} />
      <Sparkline kind="bar" label="Opened, 1 to 7 March" values={[3, 4, 2, 0, 5, 6, 7]} />
    </>
  )
}
