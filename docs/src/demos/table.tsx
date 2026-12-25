import { Badge, Table } from '@filipgutica/react-ui'

export default function TableDemo() {
  return (
    <Table label="Recent runs">
      <thead>
        <tr><th scope="col">Run</th><th scope="col">Result</th><th scope="col">Time</th></tr>
      </thead>
      <tbody>
        <tr><th scope="row">Build</th><td><Badge tone="success">Passed</Badge></td><td>42 s</td></tr>
        <tr><th scope="row">Browser tests</th><td><Badge tone="danger">Failed</Badge></td><td>118 s</td></tr>
      </tbody>
    </Table>
  )
}
