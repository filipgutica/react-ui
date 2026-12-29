import { AppHeader } from '@filipgutica/react-ui'

export default function AppHeaderDemo() {
  return (
    <AppHeader
      brand="Workshop desk"
      brandHref="#/components/app-header"
      navLabel="Workshop desk"
      links={[
        { label: 'Overview', href: '#/components/app-header', current: true },
        { label: 'Requests', href: '#/components/section-header' },
        { label: 'Reports', href: '#/components/line-chart' },
      ]}
    />
  )
}
