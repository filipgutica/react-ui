import { Badge } from '@filipgutica/react-ui'

export default function BadgeDemo() {
  return (
    <>
      <Badge tone="info">Queued</Badge>
      <Badge tone="success">Passed</Badge>
      <Badge tone="warning">Needs review</Badge>
      <Badge tone="danger">Failed</Badge>
    </>
  )
}
