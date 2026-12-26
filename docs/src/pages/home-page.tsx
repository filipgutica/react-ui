import { Alert, Badge, Button, Card, CardBody, CodeBlock, Field, Input } from '@filipgutica/react-ui'
import { Steps } from '@filipgutica/react-ui/site'

import { PageHeader, Section } from './parts.js'

const styles = `import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'`

const first = `import { Button } from '@filipgutica/react-ui'
import { useState } from 'react'

export function App() {
  const [count, setCount] = useState(0)
  return <Button onClick={() => setCount(count + 1)}>Pressed {count} times</Button>
}`

export function HomePage() {
  return (
    <article className="home">
      <PageHeader title="Component library" summary="Accessible React 19 components on Filip Gutica's design system. They need no Tailwind, and work under a strict content security policy." />
      <div className="row">
        <Button asChild size="lg"><a href="#/components/button">Start with Button</a></Button>
        <Button asChild size="lg" variant="ghost"><a href="#/sandbox/button">Open sandbox</a></Button>
      </div>
      <Card>
        <CardBody className="home__preview">
          <div><a href="#/components/button">Button</a><div className="row"><Button>Save</Button><Button variant="secondary">Preview</Button></div></div>
          <div><a href="#/components/field">Field</a><Field label="Name" description="Up to 40 characters"><Input /></Field></div>
          <div><a href="#/components/badge">Badge</a><div className="row"><Badge tone="info">Queued</Badge><Badge tone="success">Passed</Badge><Badge tone="danger">Failed</Badge></div></div>
          <div><a href="#/components/alert">Alert</a><Alert tone="success">The theme was imported.</Alert></div>
        </CardBody>
      </Card>
      <Section id="start" title="Get started">
        <Steps>
          <li>
            <h3>Install the package</h3>
            <CodeBlock variant="compact" language="sh" code="pnpm add @filipgutica/react-ui" />
          </li>
          <li>
            <h3>Load the styles</h3>
            <p>Import both files once, where your app starts.</p>
            <CodeBlock title="main.tsx" language="tsx" code={styles} />
          </li>
          <li>
            <h3>Use a component</h3>
            <p>Press the button to change its count.</p>
            <CodeBlock title="app.tsx" language="tsx" code={first} />
          </li>
        </Steps>
      </Section>
    </article>
  )
}
