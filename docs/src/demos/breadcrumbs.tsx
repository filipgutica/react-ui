import { Breadcrumbs } from '@filipgutica/react-ui'

export default function BreadcrumbsDemo() {
  return (
    <Breadcrumbs
      label="Example breadcrumb"
      items={[
        { label: 'React UI', href: '#/' },
        { label: 'Card', href: '#/components/card' },
        { label: 'Breadcrumbs' },
      ]}
    />
  )
}
