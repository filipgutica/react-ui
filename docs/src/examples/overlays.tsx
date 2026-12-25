import {
  Button, Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
  ImageViewer, Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from '@filipgutica/react-ui'

const picture = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"%3E%3Crect width="800" height="500" fill="%23607d8b"/%3E%3Ccircle cx="400" cy="250" r="120" fill="%23eceff1"/%3E%3C/svg%3E'

export default function Overlays() {
  return (
    <div className="row">
      <Dialog>
        <DialogTrigger asChild><Button variant="secondary">Open dialog</Button></DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete the list?</DialogTitle>
            <DialogDescription>This removes its 12 tasks.</DialogDescription>
          </DialogHeader>
          <DialogBody>You can restore it for 30 days.</DialogBody>
          <DialogFooter>
            <DialogClose asChild><Button variant="secondary">Keep it</Button></DialogClose>
            <DialogClose asChild><Button variant="danger">Delete</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Sheet>
        <SheetTrigger asChild><Button variant="secondary">Open sheet</Button></SheetTrigger>
        <SheetContent>
          <SheetHeader><SheetTitle>Filters</SheetTitle></SheetHeader>
          <SheetBody>Filters or the detail of one item go here.</SheetBody>
        </SheetContent>
      </Sheet>
      <ImageViewer title="Sample picture" src={picture} alt="A pale circle on a grey field" width={800} height={500} trigger={<Button variant="secondary">Open picture</Button>} />
    </div>
  )
}
