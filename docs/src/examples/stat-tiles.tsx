import { StatTile, StatTiles } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function Tiles() {
  const [late, setLate] = useState(false)
  return (
    <StatTiles>
      <StatTile label="Today" value={3} href="#stat-tiles" current />
      <StatTile label="Late" value={2} context="Filter the list" current={late} onClick={() => setLate(!late)} />
      <StatTile label="Done" value={14} unit="tasks" context="This week" />
    </StatTiles>
  )
}
