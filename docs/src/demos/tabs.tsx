import { Tabs, TabsContent, TabsList, TabsTrigger } from '@filipgutica/react-ui'

export default function TabsDemo() {
  return (
    <Tabs defaultValue="open">
      <TabsList label="Tasks by state">
        <TabsTrigger value="open">Open</TabsTrigger>
        <TabsTrigger value="done">Done</TabsTrigger>
      </TabsList>
      <TabsContent value="open">Three open tasks</TabsContent>
      <TabsContent value="done">Fourteen finished tasks</TabsContent>
    </Tabs>
  )
}
