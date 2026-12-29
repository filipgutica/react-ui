import { LineChart } from '@filipgutica/react-ui/charts'

export default function LineChartDemo() {
  return (
    <LineChart
      title="Requests closed"
      headingLevel={3}
      unit="Requests"
      categoryLabel="Week"
      series={[{ key: 'north', label: 'North workshop' }, { key: 'south', label: 'South workshop' }]}
      data={[
        { label: 'Week 6', north: 8, south: 5 },
        { label: 'Week 7', north: 11, south: null },
        { label: 'Week 8', north: 0, south: 7 },
        { label: 'Week 9', north: 9, south: 12 },
      ]}
      note="South sent no report in week 7."
    />
  )
}
