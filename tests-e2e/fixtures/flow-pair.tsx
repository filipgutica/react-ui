import { Card, CardBody } from '@filipgutica/react-ui'
import { FlowDiagram } from '@filipgutica/react-ui/charts'

/** One node in each column, so both of them fill the drawing. */
export const FlowPair = () => (
  <Card><CardBody>
    <FlowDiagram title="Minutes of use" columns={[{ label: 'Workshop', nodes: [{ id: 'north', label: 'North' }] }, { label: 'Tool', nodes: [{ id: 'saw', label: 'Saw' }] }]} links={[{ source: 'north', target: 'saw', value: 12 }]} />
  </CardBody></Card>
)
