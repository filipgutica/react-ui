import { Progress } from '@filipgutica/react-ui'

export default function ProgressDemo() {
  return (
    <>
      <Progress label="Import" value={3} max={5} />
      <span>3 of 5 files</span>
    </>
  )
}
