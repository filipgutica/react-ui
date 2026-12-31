import { Button, Example, Table } from '@filipgutica/react-ui'
import type { ComponentType } from 'react'

import type { ComponentDoc, PropDoc } from '../component-docs.js'
import { examples } from '../examples.js'
import { PageHeader, Section } from './parts.js'

const demos = import.meta.glob<ComponentType>('../demos/*.tsx', { eager: true, import: 'default' })
const sources = import.meta.glob<string>('../demos/*.tsx', { eager: true, query: '?raw', import: 'default' })

function PropsTable({ name, props }: { name: string, props: readonly PropDoc[] }) {
  return (
    <Table label={`${name} props`} className="props-table">
      <thead>
        <tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">Description</th></tr>
      </thead>
      <tbody>
        {props.map(prop => (
          <tr key={prop.name}>
            <th scope="row"><code>{prop.name}</code><small>{prop.required ? 'Required' : 'Optional'}</small></th>
            <td><code>{prop.type}</code></td>
            <td>{prop.default === undefined ? 'None' : <code>{prop.default}</code>}</td>
            <td>{prop.description}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

export function ComponentPage({ doc }: { doc: ComponentDoc }) {
  const Demo = demos[`../demos/${doc.slug}.tsx`]!
  const parts = Object.entries(doc.parts)
  const documented = parts.filter(([, props]) => props.length > 0)
  const native = parts.filter(([, props]) => props.length === 0).map(([name]) => name)
  const more = doc.more && examples[doc.more.example]
  return (
    <article>
      <PageHeader
        title={doc.title}
        summary={doc.summary}
        detail={`import { ${parts[0]![0]} } from '${doc.from}'`}
        action={<Button asChild><a href={`#/sandbox/${doc.slug}`}>Open sandbox</a></Button>}
      />
      {doc.when && <>
        <Section id="when-to-use" title="When to use"><ul>{doc.when.use.map(rule => <li key={rule}>{rule}</li>)}</ul></Section>
        <Section id="when-not-to-use" title="When not to use"><ul>{doc.when.avoid.map(rule => <li key={rule}>{rule}</li>)}</ul></Section>
      </>}
      <Section id="usage" title="Usage"><ul>{doc.usage.map(rule => <li key={rule}>{rule}</li>)}</ul></Section>
      <Section id="example" title="Example" intro={doc.example}>
        <Example language="tsx" code={sources[`../demos/${doc.slug}.tsx`]!.trim()}><Demo /></Example>
      </Section>
      <Section id="props" title="Props" intro="Each part also takes the native props of the element it draws, such as className and ref.">
        {documented.map(([name, props]) => (
          <div key={name} className="props">
            {parts.length > 1 ? <h3>{name}</h3> : null}
            <PropsTable name={name} props={props} />
          </div>
        ))}
        {native.length > 0 ? <p>{documented.length > 0 ? 'Only native props: ' : 'It adds no props of its own: '}{native.map((name, index) => <span key={name}>{index > 0 ? ', ' : ''}<code>{name}</code></span>)}.</p> : null}
      </Section>
      {doc.more && more
        ? (
            <Section id="more" title={doc.more.title} intro={doc.more.description}>
              <Example language="tsx" code={more.source}><more.Component /></Example>
            </Section>
          )
        : null}
    </article>
  )
}
