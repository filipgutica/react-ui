import { Button, ImageViewer } from '@filipgutica/react-ui'

const picture = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"%3E%3Crect width="800" height="500" fill="%23607d8b"/%3E%3Ccircle cx="400" cy="250" r="120" fill="%23eceff1"/%3E%3C/svg%3E'

export default function ImageViewerDemo() {
  return (
    <ImageViewer
      title="Sample picture"
      src={picture}
      alt="A pale circle on a grey field"
      width={800}
      height={500}
      trigger={<Button variant="secondary">Open picture</Button>}
    />
  )
}
