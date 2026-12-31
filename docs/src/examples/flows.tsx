import { Card, CardBody } from '@filipgutica/react-ui'
import { FlowDiagram } from '@filipgutica/react-ui/charts'

const tools = ['Cordless drill with the long battery and two chargers', 'Lathe', 'Bandsaw', 'Router', 'Sander', 'Planer', 'Jigsaw', 'Clamps', 'Vice', 'Chisels']

/** One very large link beside many tiny ones, a long name, a link with no data, and a measured zero. */
export default function Flows() {
  return (
    <Card>
      <CardBody>
        <FlowDiagram
          title="Minutes of use"
          value="12,390,500"
          context="1 to 7 March"
          unit="Minutes"
          columns={[
            { label: 'Workshop', nodes: [{ id: 'north', label: 'North workshop' }, { id: 'annex', label: 'Annex' }, { id: 'shed', label: 'Shed' }] },
            { label: 'Tool', nodes: tools.map((label, index) => ({ id: `tool-${index}`, label })) },
            { label: 'Booked by', nodes: [{ id: 'member', label: 'Member' }, { id: 'guest', label: 'Guest', slot: 2 }] },
          ]}
          links={[
            { source: 'north', target: 'tool-0', value: 12_350_000 },
            ...tools.slice(1).map((_, index) => ({ source: 'annex', target: `tool-${index + 1}`, value: 900 * (index + 1) })),
            { source: 'shed', target: 'tool-0', value: null },
            { source: 'shed', target: 'tool-2', value: 0 },
            { source: 'tool-0', target: 'member', value: 8_600_000 },
            { source: 'tool-0', target: 'guest', value: 3_700_000 },
            ...tools.slice(1).map((_, index) => ({ source: `tool-${index + 1}`, target: index % 3 ? 'member' : 'guest', value: 900 * (index + 1) })),
          ]}
          note="The shed did not report its drill."
        />
      </CardBody>
    </Card>
  )
}
