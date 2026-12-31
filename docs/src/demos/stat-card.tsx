import { Change, StatCard, StatCards } from '@filipgutica/react-ui'

const days = ['Mar 1', 'Mar 2', 'Mar 3', 'Mar 4', 'Mar 5', 'Mar 6', 'Mar 7']

export default function StatCardDemo() {
  return (
    <StatCards>
      <StatCard label="Opened" value={27} change={<Change direction="up">29%</Change>} context="vs prior 7d" sparkline={{ kind: 'bar', label: 'Daily, 1 to 7 March', labels: days, values: [3, 4, 2, 0, 5, 6, 7] }} />
      <StatCard label="Closed" value={14} context="5 of 7d recorded" sparkline={{ label: 'Daily, 1 to 7 March', labels: days, values: [4, 3, null, 2, null, 0, 5] }} />
      <StatCard label="Today" value={5} context="2 overdue" href="#/components/stat-card" />
    </StatCards>
  )
}
