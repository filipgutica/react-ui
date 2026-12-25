import {
  Breadcrumbs, Button, Card, CardActions, CardBody, CardFooter, CardHeader, CardTitle, Figure, Tabs, TabsContent, TabsList, TabsTrigger,
} from '@filipgutica/react-ui'

export default function Structure() {
  return (
    <>
      <Breadcrumbs items={[{ label: 'Home', href: '#structure' }, { label: 'Lists', href: '#structure' }, { label: 'Groceries' }]} />
      <Card>
        <CardHeader><CardTitle>Groceries</CardTitle><CardActions><Button size="sm" variant="secondary">Share</Button></CardActions></CardHeader>
        <CardBody>Eight items for the weekend.</CardBody>
        <CardFooter>Updated today</CardFooter>
      </Card>
      <Tabs defaultValue="open">
        <TabsList label="Tasks by state"><TabsTrigger value="open">Open</TabsTrigger><TabsTrigger value="done">Done</TabsTrigger></TabsList>
        <TabsContent value="open">Three open tasks</TabsContent>
        <TabsContent value="done">Fourteen finished tasks</TabsContent>
      </Tabs>
      <Figure number={1} caption="Tasks finished each day">Mon 3, Tue 5, Wed 6</Figure>
    </>
  )
}
