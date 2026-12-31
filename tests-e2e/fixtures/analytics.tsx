import './analytics.css'

import { AppHeader, BarList, Card, Change, CardBody, CoverageStrip, SectionHeader, SegmentedControl, Sparkline, StatTile, StatTiles, StatusLine } from '@filipgutica/react-ui'
import { LineChart, StackedBarChart } from '@filipgutica/react-ui/charts'
import { useState } from 'react'

const pages = ['Overview', 'Requests', 'Workshops', 'Equipment', 'Reports', 'Settings']
const days = [3, 4, null, 0, 5, 6, 7].map((north, index) => ({ label: `${index + 1} March`, north, south: index < 5 ? index + 2 : null }))
const labels = days.map(({ label }) => label)
const series = [{ key: 'north', label: 'North workshop', slot: 1 }, { key: 'south', label: 'South workshop', slot: 2 }] as const

/** An analytics page: the app's header, a page title with its status, tiles with trends, and charts with a filter. */
export function Analytics() {
  const [shown, setShown] = useState<'both' | 'south' | 'none'>('both')
  const [filtered, setFiltered] = useState(true)
  const lines = shown === 'both' ? series : shown === 'south' ? series.slice(1) : []
  return (
    <>
      <AppHeader brand="Workshop desk" links={pages.map((label, index) => ({ label, href: `#/${label.toLowerCase()}`, current: index === 0 }))} />
      {/* The fixture page is a main already. */}
      <div id="main" className="analytics">
        <SectionHeader level={1} title="Overview" meta="1 to 7 March" actions={<SegmentedControl label="Workshops" size="sm" variant="plain" value={shown} onValueChange={setShown} items={[{ value: 'both', label: 'Both' }, { value: 'south', label: 'South' }, { value: 'none', label: 'None' }]} />}>
          <StatusLine tone="warning">One workshop sent no report on 3 March.</StatusLine>
        </SectionHeader>
        <StatTiles>
          <StatTile label="Closed" value={25} context="6 of 7d recorded" href="#/requests" trend={<Sparkline label="Daily, 1 to 7 March" labels={labels} formatValue={value => `${value} closed`} values={days.map(({ north }) => north)} />} />
          <StatTile label="Late" value={0} change={<Change direction="down" tone="good">100%</Change>} context="vs prior 7d" trend={<Sparkline label="Daily, 1 to 7 March" values={[0, 0, 0, 0, 0, 0, 0]} />} />
          <StatTile label="Opened" value={31} change={<Change direction="up" tone="bad">14.8%</Change>} context="vs prior 7d" onClick={() => setFiltered(!filtered)} current={filtered} trend={<Sparkline kind="bar" label="Daily, 1 to 7 March" labels={labels} values={[3, 6, null, 0, 8, 7, 7]} />} />
        </StatTiles>
        <CoverageStrip label="North, 1 to 7 March" values={[null, true, false, true, true, true, true]} />
        <BarList label="By workshop" total={{ value: 'both', label: 'Both workshops', amount: 45 }} value={shown} onValueChange={setShown} items={[{ value: 'south', label: 'South', amount: 20 }, { value: 'none', label: 'Annex', amount: null }]} />
        <div className="analytics-charts">
          <Card><CardBody><LineChart title="Closed each day" info="A request counts on the day its last item came back." data={days} series={lines} unit="Requests" categoryLabel="Day" note="A gap is a day with no report." /></CardBody></Card>
          <Card><CardBody><LineChart title="Closed vs prior 7 days" value="25" change={<Change direction="up">4</Change>} context="vs prior 7 days" data={days.map(({ label, north }, index) => ({ label, now: north, before: index + 1 }))} series={[{ key: 'now', label: 'These 7 days' }, { key: 'before', label: 'Prior 7 days', quiet: true }]} categoryLabel="Day" /></CardBody></Card>
          <Card><CardBody><StackedBarChart title="Requests each week" data={[{ label: 'Week 9', open: 4, closed: 9 }, { label: 'Week 10', open: 0, closed: 0 }, { label: 'Week 11', open: null, closed: null }]} series={[{ key: 'closed', label: 'Closed' }, { key: 'open', label: 'Open' }]} /></CardBody></Card>
          <Card><CardBody><StackedBarChart title="Requests by workshop" orientation="horizontal" categoryLabel="Workshop" data={[{ label: 'North', open: 9, closed: 28 }, { label: 'Tools', open: null, closed: 6 }, { label: 'Annex', open: null, closed: null }]} series={[{ key: 'closed', label: 'Closed' }, { key: 'open', label: 'Open' }]} /></CardBody></Card>
        </div>
      </div>
    </>
  )
}
