import { Example } from '@filipgutica/react-ui'

import { examples } from '../examples.js'
import { PageHeader } from './parts.js'

export function ExamplePage({ slug, title, summary }: { slug: string, title: string, summary: string }) {
  const { Component, source } = examples[slug]!
  return (
    <article>
      <PageHeader title={title} summary={summary} />
      <Example className="example-page" language="tsx" code={source}><Component /></Example>
    </article>
  )
}
