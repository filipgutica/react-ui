import { ToggleButton } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function ToggleButtonDemo() {
  const [focus, setFocus] = useState(false)
  return (
    <>
      <ToggleButton pressed={focus} onPressedChange={setFocus} description="Hides finished tasks">Focus mode</ToggleButton>
      <p role="status">{focus ? '3 open tasks' : '3 open tasks, 14 finished'}</p>
    </>
  )
}
