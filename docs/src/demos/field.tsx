import { Field, Input } from '@filipgutica/react-ui'

export default function FieldDemo() {
  return (
    <Field label="Project name" description="Up to 40 characters">
      <Input name="project" maxLength={40} />
    </Field>
  )
}
