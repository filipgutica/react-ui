import { StatTile, StatTiles } from '@filipgutica/react-ui'

export default function StatTileDemo() {
  return (
    <StatTiles>
      <StatTile label="Today" value={5} context="2 overdue" href="#/components/stat-tile" />
      <StatTile label="Done" value={14} unit="tasks" context="This week" />
    </StatTiles>
  )
}
