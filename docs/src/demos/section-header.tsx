import { Button, SectionHeader, StatusLine } from '@filipgutica/react-ui'

export default function SectionHeaderDemo() {
  return (
    <SectionHeader
      title="Open requests"
      actions={<Button size="sm" variant="secondary">Export</Button>}
      meta="1 to 7 March · three workshops"
    >
      <StatusLine tone="warning">One workshop has not reported since 4 March.</StatusLine>
    </SectionHeader>
  )
}
