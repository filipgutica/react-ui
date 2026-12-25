import { Field, Select } from '@filipgutica/react-ui'

export default function SelectDemo() {
  return (
    <Field label="Status">
      <Select defaultValue="all">
        <option value="all">All statuses</option>
        <option value="passed">Passed</option>
        <option value="failed">Failed</option>
      </Select>
    </Field>
  )
}
