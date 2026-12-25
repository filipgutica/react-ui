import { Button, Card, CardBody, CardHeader, CardTitle, Checkbox, Example, Field, Input, Select, Slider } from '@filipgutica/react-ui'
import { useState } from 'react'

import type { ComponentDoc } from '../component-docs.js'
import { sandboxes } from '../sandboxes.js'
import type { Control, Sandbox, Value } from '../sandboxes.js'
import { toCode } from '../to-code.js'
import { PageHeader } from './parts.js'

function ControlField({ control: { label, options, range }, value, onChange }: { control: Control, value: Value, onChange: (value: Value) => void }) {
  if (typeof value === 'boolean') return <Checkbox checked={value} onCheckedChange={onChange}>{label}</Checkbox>
  if (typeof value === 'number') {
    return (
      <Field label={<>{label}: {value}</>}>
        <Slider label={label} value={value} min={range![0]} max={range![1]} onValueChange={onChange} />
      </Field>
    )
  }
  return (
    <Field label={label}>
      {options
        ? <Select value={value} onChange={event => onChange(event.currentTarget.value)}>{options.map(option => <option key={option}>{option}</option>)}</Select>
        : <Input value={value} onChange={event => onChange(event.currentTarget.value)} />}
    </Field>
  )
}

export function SandboxPage({ doc }: { doc: ComponentDoc }) {
  const { controls, draw, prefix }: Sandbox = sandboxes[doc.slug]!
  const [values, setValues] = useState<Record<string, Value>>(() => Object.fromEntries(Object.entries(controls).map(([key, { start }]) => [key, start])))
  const given = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === controls[key]!.omit ? undefined : value]))
  // Each sandbox's own controls make its values, so the two types always agree.
  const tree = draw(given as never)
  return (
    <article>
      <PageHeader
        title={`${doc.title} sandbox`}
        summary="Change the controls. The preview and its code follow."
        action={<Button asChild variant="secondary"><a href={`#/components/${doc.slug}`}>View documentation</a></Button>}
      />
      <div className="sandbox">
        <Card>
          <CardHeader><CardTitle asChild><h2>Controls</h2></CardTitle></CardHeader>
          <CardBody className="sandbox__controls">
            {Object.entries(controls).map(([key, control]) => (
              <ControlField key={key} control={control} value={values[key]!} onChange={value => setValues(all => ({ ...all, [key]: value }))} />
            ))}
          </CardBody>
        </Card>
        <Example language="tsx" code={toCode(tree, { prefix })}>{tree}</Example>
      </div>
    </article>
  )
}
