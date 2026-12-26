import { Button, Card, CardActions, CardBody, CardHeader, CardTitle } from '@filipgutica/react-ui'
import { SiteHeader } from '@filipgutica/react-ui/site'
import { useState } from 'react'

const pages = ['Overview', 'Documentation examples', 'Release notes', 'Product examples']

/** Parts whose content is wider than a phone. */
export function Narrow() {
  const [current, setCurrent] = useState('Product examples')
  return (
    <>
      <SiteHeader project="react-ui" projectsUrl={null} links={pages.map(label => ({ label, href: `#${label}`, current: label === current }))}>
        <Button size="sm" onClick={() => setCurrent('Overview')}>Open the first page</Button>
      </SiteHeader>
      <Card data-testid="three-actions">
        <CardHeader>
          <CardTitle>March report</CardTitle>
          <CardActions><Button>Download PDF</Button><Button variant="secondary">Share report</Button><Button variant="secondary">View history</Button></CardActions>
        </CardHeader>
        <CardBody>Updated today at 9:40 AM</CardBody>
      </Card>
      <Card data-testid="one-action">
        <CardHeader>
          <CardTitle>Everything that the team finished in the first week of March</CardTitle>
          <CardActions><Button variant="ghost" size="sm">View</Button></CardActions>
        </CardHeader>
        <CardBody>12 tasks</CardBody>
      </Card>
      <Card data-testid="one-action-described">
        <CardHeader>
          <div><CardTitle>March</CardTitle><p>Everything that the team finished in the first week</p></div>
          <CardActions><Button variant="ghost" size="sm">View</Button></CardActions>
        </CardHeader>
      </Card>
      <Card data-testid="compact" style={{ width: 200 }}>
        <CardHeader>
          <CardTitle>Release notes for March</CardTitle>
          <CardActions><Button size="sm">View</Button></CardActions>
        </CardHeader>
      </Card>
      <Card data-testid="mixed" style={{ width: 190 }}>
        <CardHeader>
          <CardTitle>Reports</CardTitle>
          <CardActions><Button>Download PDF</Button><Button iconOnly aria-label="Refresh">↻</Button></CardActions>
        </CardHeader>
      </Card>
    </>
  )
}
