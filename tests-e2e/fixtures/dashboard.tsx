import './dashboard.css'

import { Badge, Breadcrumbs, Button, Card, CardActions, CardBody, CardFooter, CardHeader, CardTitle, Progress, StatTile, StatTiles, Tabs, TabsContent, TabsList, TabsTrigger } from '@filipgutica/react-ui'
import { SiteNav } from '@filipgutica/react-ui/site'
import { useState } from 'react'

const groups = [
  { items: [{ label: 'Overview', href: '#/overview', current: true }, { label: 'Activity', href: '#/activity' }] },
  { label: 'Requests', items: [{ label: 'All requests', href: '#/requests' }, { label: 'Waiting for a reply', href: '#/waiting' }, { label: 'Closed', href: '#/closed' }] },
  { label: 'Places', items: [{ label: 'Workshops', href: '#/workshops' }, { label: 'Equipment and shared tools for every workshop', href: '#/equipment' }] },
]
const cards = [
  { title: 'Replace the lathe belt', state: 'Late', tone: 'danger', detail: 'North workshop', due: 'Due 4 March', owner: 'Ana', progress: 20 },
  { title: 'Order safety glasses for the visiting groups and the spring open day', state: 'Waiting', tone: 'warning', detail: 'All workshops', due: 'Due 9 March', owner: 'Ben', progress: 60 },
  { title: 'Label the paint store', state: 'Done', tone: 'success', detail: 'South workshop', due: 'Closed 1 March', owner: 'Chloe', progress: 100 },
] as const

/**
 * A synthetic application page that puts the dashboard parts side by side: navigation, breadcrumbs, heading,
 * tiles, cards, and tabs. @filipgutica/ui draws the same content in its own dashboard fixture.
 */
export function Dashboard() {
  const [filtered, setFiltered] = useState(false)
  return (
    <div className="dashboard">
      <SiteNav label="Workshop desk" groups={groups} />
      <div className="dashboard-page">
        <header>
          <Breadcrumbs items={[{ label: 'Workshop desk', href: '#/' }, { label: 'Overview' }]} />
          <h1>Workshop overview</h1>
          <p>Open requests across three workshops, 1 to 7 March</p>
        </header>
        <StatTiles>
          <StatTile label="Open requests" value={18} context="3 more than last week" href="#/requests" />
          <StatTile label="Late" value={2} context="Show only late requests" current={filtered} onClick={() => setFiltered(!filtered)} />
          <StatTile label="Closed" value={11} context="This week" />
        </StatTiles>
        <Tabs defaultValue="board">
          <TabsList label="Requests" size="sm">
            <TabsTrigger value="board">Board</TabsTrigger>
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="board">
            <div className="dashboard-grid">
              {cards.map(card => (
                <Card key={card.title}>
                  <CardHeader>
                    <CardTitle asChild><h2>{card.title}</h2></CardTitle>
                    <CardActions><Badge tone={card.tone}>{card.state}</Badge></CardActions>
                  </CardHeader>
                  <CardBody>
                    <p>{card.detail}</p>
                    <Progress label={card.title} value={card.progress} />
                  </CardBody>
                  <CardFooter><span>{card.due}</span><span>{card.owner}</span></CardFooter>
                </Card>
              ))}
            </div>
          </TabsContent>
          <TabsContent value="summary">Nothing recorded</TabsContent>
          <TabsContent value="history">Nothing recorded</TabsContent>
        </Tabs>
        <div className="dashboard-actions">
          <Button>New request</Button>
          <Button variant="secondary" disabled>Export</Button>
        </div>
      </div>
    </div>
  )
}
