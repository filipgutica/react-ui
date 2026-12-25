import {
  Button, Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@filipgutica/react-ui'

export default function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="secondary">Remove theme</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Remove the theme?</DialogTitle></DialogHeader>
        <DialogBody>This removes the saved theme from this browser.</DialogBody>
        <DialogFooter>
          <DialogClose asChild><Button variant="secondary">Keep it</Button></DialogClose>
          <DialogClose asChild><Button variant="danger">Remove</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
