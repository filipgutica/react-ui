import { FlowDiagram } from '@filipgutica/react-ui/charts'

export default function FlowDiagramDemo() {
  return (
    <FlowDiagram
      title="Loans by workshop"
      headingLevel={3}
      unit="Loans"
      columns={[
        { label: 'Workshop', nodes: [{ id: 'north', label: 'North' }, { id: 'south', label: 'South' }] },
        { label: 'Tool', nodes: [{ id: 'saws', label: 'Saws' }, { id: 'drills', label: 'Drills' }, { id: 'lathes', label: 'Lathes' }] },
        { label: 'Result', nodes: [{ id: 'on-time', label: 'On time' }, { id: 'late', label: 'Late', slot: 2 }] },
      ]}
      links={[
        { source: 'north', target: 'saws', value: 48 },
        { source: 'north', target: 'drills', value: 30 },
        { source: 'south', target: 'drills', value: 26 },
        { source: 'south', target: 'lathes', value: 12 },
        { source: 'saws', target: 'on-time', value: 41 },
        { source: 'saws', target: 'late', value: 7 },
        { source: 'drills', target: 'on-time', value: 50 },
        { source: 'drills', target: 'late', value: 6 },
        { source: 'lathes', target: 'on-time', value: 9 },
        { source: 'lathes', target: 'late', value: 3 },
      ]}
    />
  )
}
