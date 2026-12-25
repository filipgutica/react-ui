import { SiteHeader } from '@filipgutica/react-ui/site'

export default function SiteHeaderDemo() {
  return (
    <SiteHeader
      project="react-ui"
      links={[
        { label: 'Guide', href: '#/components/site-header', current: true },
        { label: 'Releases', href: 'https://github.com/filipgutica/react-ui/releases' },
      ]}
    />
  )
}
