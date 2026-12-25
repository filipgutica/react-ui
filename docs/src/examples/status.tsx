import { Alert, Badge, Progress, Score } from '@filipgutica/react-ui'

export default function Status() {
  return (
    <>
      <Alert>Changes save as you type.</Alert>
      <Alert tone="warning">You are offline. New tasks wait here until you reconnect.</Alert>
      <Alert tone="danger">The list did not load. Try again.</Alert>
      <div className="row">
        <Badge>Draft</Badge>
        <Badge tone="info">New</Badge>
        <Badge tone="success">Done</Badge>
        <Badge tone="warning">Due soon</Badge>
        <Badge tone="danger">Late</Badge>
        <Score score={2} />
      </div>
      <Progress label="Upload" value={60} />
      <Progress label="Sync" value={null} />
    </>
  )
}
