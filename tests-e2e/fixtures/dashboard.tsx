import './dashboard.css'

import { Badge, Breadcrumbs, Button, Card, CardActions, CardBody, CardFooter, CardHeader, CardTitle, Progress, StatCard, StatCards, Table, Tabs, TabsContent, TabsList, TabsTrigger } from '@filipgutica/react-ui'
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

const workshops = [
  { name: 'North workshop', lead: 'Ana', open: 9, room: 'Room 2' },
  { name: 'South workshop', lead: 'Ben', open: 7, room: '' },
  { name: 'Shared tools and equipment for every visiting group', lead: 'Chloe', open: 2, room: 'Room 5' },
]

/** A synthetic application page that puts the dashboard parts side by side: navigation, breadcrumbs, heading, stat cards, cards, tabs, and a table. */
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
        <StatCards>
          <StatCard label="Open requests" value={18} context="3 more than last week" href="#/requests" />
          <StatCard label="Late" value={2} context="Show only late requests" current={filtered} onClick={() => setFiltered(!filtered)} />
          <StatCard label="Closed" value={11} context="This week" />
        </StatCards>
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
        <section>
          <h2>Workshops</h2>
          <Table label="Workshops" stack>
            <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Workshop</th><th role="columnheader" scope="col">Lead</th><th role="columnheader" scope="col">Room</th><th role="columnheader" scope="col" data-numeric="">Open</th></tr></thead>
            <tbody role="rowgroup">
              {workshops.map(({ name, lead, open, room }, index) => (
                <tr key={name} role="row" aria-selected={index === 1 ? true : undefined}>
                  <th role="rowheader" scope="row">{index < 2 ? <a href={`#/workshops/${index}`}>{name}</a> : name}</th>
                  <td role="cell" data-label="Lead">Led by <a href={`#/people/${lead}`}>{lead}</a></td>
                  <td role="cell" data-label="Room">{room}</td>
                  <td role="cell" data-label="Open" data-numeric="">{open}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>
        <div className="dashboard-actions">
          <Button>New request</Button>
          <Button variant="secondary" disabled>Export</Button>
        </div>
      </div>
    </div>
  )
}
