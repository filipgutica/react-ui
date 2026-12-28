import { Badge, Table } from '@filipgutica/react-ui'

export default function TableDemo() {
  return (
    <Table label="Recent runs" role="table">
      <thead role="rowgroup">
        <tr role="row"><th role="columnheader" scope="col">Run</th><th role="columnheader" scope="col">Result</th><th role="columnheader" scope="col" data-numeric="">Time</th></tr>
      </thead>
      <tbody role="rowgroup">
        <tr role="row"><th role="rowheader" scope="row">Build</th><td role="cell" data-label="Result"><Badge tone="success">Passed</Badge></td><td role="cell" data-label="Time" data-numeric="">42 s</td></tr>
        <tr role="row"><th role="rowheader" scope="row">Browser tests</th><td role="cell" data-label="Result"><Badge tone="danger">Failed</Badge></td><td role="cell" data-label="Time" data-numeric="">118 s</td></tr>
      </tbody>
    </Table>
  )
}
