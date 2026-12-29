import { StackedBarChart } from '@filipgutica/react-ui/charts'

export default function StackedBarChartDemo() {
  return (
    <StackedBarChart
      title="Requests by workshop"
      headingLevel={3}
      orientation="horizontal"
      categoryLabel="Workshop"
      series={[{ key: 'closed', label: 'Closed' }, { key: 'open', label: 'Open' }]}
      data={[
        { label: 'North', closed: 28, open: 9 },
        { label: 'South', closed: 24, open: 7 },
        { label: 'Shared tools', closed: 6, open: null },
      ]}
    />
  )
}
