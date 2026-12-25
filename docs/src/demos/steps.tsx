import { CodeBlock } from '@filipgutica/react-ui'
import { Prose, Steps } from '@filipgutica/react-ui/site'

export default function StepsDemo() {
  return (
    <Prose>
      <Steps>
        <li>
          <h3>Install the package</h3>
          <CodeBlock variant="compact" language="sh" code="pnpm add @filipgutica/react-ui" />
        </li>
        <li>
          <h3>Load the styles</h3>
          <p>Import both stylesheets once.</p>
        </li>
      </Steps>
    </Prose>
  )
}
