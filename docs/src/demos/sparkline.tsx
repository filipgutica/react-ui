import { Change, Sparkline, StatTile, StatTiles } from '@filipgutica/react-ui'

export default function SparklineDemo() {
  return (
    <StatTiles>
      <StatTile label="Opened" value={27} change={<Change direction="up">6</Change>} context="vs prior 7 days" trend={<Sparkline kind="bar" label="Daily, 1 to 7 March" values={[3, 4, 2, 0, 5, 6, 7]} />} />
      <StatTile label="Closed" value={14} context="5 of 7 days recorded" trend={<Sparkline label="Daily, 1 to 7 March" values={[4, 3, null, 2, null, 0, 5]} />} />
    </StatTiles>
  )
}
