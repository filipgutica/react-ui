import { Field, Input, Select, Textarea } from '@filipgutica/react-ui'

export default function Fields() {
  return (
    <>
      <Field label="Name" description="Up to 64 characters"><Input maxLength={64} /></Field>
      <Field label="Email" error="Enter an address with an @"><Input type="email" defaultValue="sam.example" /></Field>
      <Field label="Time"><Input type="time" defaultValue="09:00" /></Field>
      <Field label="Repeat">
        <Select defaultValue="never">
          <option value="never">Never</option>
          <option value="daily">Every day</option>
          <option value="weekly">Every week</option>
        </Select>
      </Field>
      <Field label="Notes"><Textarea /></Field>
    </>
  )
}
