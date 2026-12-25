import { Button, Card, CardActions, CardBody, CardFooter, CardHeader, CardTitle } from '@filipgutica/react-ui'

export default function CardDemo() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Session summary</CardTitle>
        <CardActions><Button variant="ghost" size="sm">View</Button></CardActions>
      </CardHeader>
      <CardBody>12 tool calls across 4 turns.</CardBody>
      <CardFooter>Updated just now</CardFooter>
    </Card>
  )
}
