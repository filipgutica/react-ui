import { StatCard, StatCards } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function Tiles() {
  const [late, setLate] = useState(false)
  return (
    <StatCards>
      <StatCard label="Today" value={3} href="#stat-cards" current />
      <StatCard label="Late" value={2} context="Filter the list" current={late} onClick={() => setLate(!late)} />
      <StatCard label="Done" value={14} unit="tasks" context="This week" />
    </StatCards>
  )
}
