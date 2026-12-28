import { Button, CodeBlock, Example, Table } from '@filipgutica/react-ui'

import { pageClasses } from '../component-docs.js'
import { examples } from '../examples.js'
import { PageHeader, Section } from './parts.js'

const shell = `<div className="fg-site-docs">
  <SiteHeader project="react-ui" />
  <SiteNav label="On this page" groups={sections} />
  <main id="main">
    <section className="fg-site-hero">…</section>
    <section>…</section>
  </main>
  <footer className="fg-site-footer">…</footer>
</div>`

export function PageClassesPage() {
  const { Component, source } = examples['page-classes']!
  return (
    <article>
      <PageHeader
        title="Page classes"
        summary="Classes in site.css for your own elements on a project page. They need no component and no JavaScript."
        action={<Button asChild><a href="./project-site.html">Open the example page</a></Button>}
      />
      <Section id="shell" title="The page" intro="Put fg-site-docs on the element around the header, SiteNav, main, and the footer. Each of the four must be its direct child.">
        <CodeBlock language="tsx" code={shell} />
      </Section>
      <Section id="classes" title="Classes">
        <Table label="Page classes" className="props-table">
          <thead><tr><th scope="col">Class</th><th scope="col">Put it on</th><th scope="col">What it does</th></tr></thead>
          <tbody>{pageClasses.map(({ name, element, description }) => <tr key={name}><th scope="row"><code>{name}</code></th><td>{element}</td><td>{description}</td></tr>)}</tbody>
        </Table>
      </Section>
      <Section id="example" title="Example" intro="The hero and the page itself are on the example page.">
        <Example language="tsx" code={source}><Component /></Example>
      </Section>
    </article>
  )
}
