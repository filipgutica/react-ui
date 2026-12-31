import { Change, Sparkline, StatTile, StatTiles } from '@filipgutica/react-ui'

const days = ['Mar 1', 'Mar 2', 'Mar 3', 'Mar 4', 'Mar 5', 'Mar 6', 'Mar 7']

export default function SparklineDemo() {
  return (
    <StatTiles>
      <StatTile label="Opened" value={27} change={<Change direction="up">28.6%</Change>} context="vs prior 7d" trend={<Sparkline kind="bar" label="Daily, 1 to 7 March" labels={days} values={[3, 4, 2, 0, 5, 6, 7]} />} />
      <StatTile label="Closed" value={14} context="5 of 7d recorded" trend={<Sparkline label="Daily, 1 to 7 March" labels={days} values={[4, 3, null, 2, null, 0, 5]} />} />
    </StatTiles>
  )
}
