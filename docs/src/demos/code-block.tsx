import { CodeBlock } from '@filipgutica/react-ui'

const source = `export const greet = (name: string) => {
  return \`Hello, \${name}\`
}`

export default function CodeBlockDemo() {
  return (
    <>
      <CodeBlock title="greet.ts" language="ts" code={source} />
      <CodeBlock variant="compact" language="sh" code="pnpm add @filipgutica/react-ui" />
    </>
  )
}
