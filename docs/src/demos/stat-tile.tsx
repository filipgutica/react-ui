import { Change, StatTile, StatTiles } from '@filipgutica/react-ui'

export default function StatTileDemo() {
  return (
    <StatTiles>
      <StatTile label="Today" value={5} context="2 overdue" href="#/components/stat-tile" />
      <StatTile label="Done" value={14} unit="tasks" change={<Change direction="up" tone="good">16.7%</Change>} context="vs prior 7d" />
    </StatTiles>
  )
}
