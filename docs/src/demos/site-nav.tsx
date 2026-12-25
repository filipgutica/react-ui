import { SiteNav } from '@filipgutica/react-ui/site'

export default function SiteNavDemo() {
  return (
    <SiteNav
      label="Example pages"
      groups={[
        { items: [{ label: 'Site navigation', href: '#/components/site-nav', current: true }] },
        {
          label: 'Actions',
          items: [
            { label: 'Button', href: '#/components/button' },
            { label: 'Overflow menu', href: '#/components/overflow-menu' },
          ],
        },
      ]}
    />
  )
}
