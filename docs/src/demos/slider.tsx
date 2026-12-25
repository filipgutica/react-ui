import { Slider } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function SliderDemo() {
  const [threshold, setThreshold] = useState(60)
  return (
    <>
      <Slider label="Confidence threshold" value={threshold} onValueChange={setThreshold} />
      <span>{threshold}%</span>
    </>
  )
}
