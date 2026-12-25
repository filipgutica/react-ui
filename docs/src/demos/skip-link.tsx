import { SkipLink } from '@filipgutica/react-ui/site'

export default function SkipLinkDemo() {
  return (
    <>
      <p>Move focus here with Tab to show the link at the top of the window.</p>
      <SkipLink targetId="main" />
    </>
  )
}
