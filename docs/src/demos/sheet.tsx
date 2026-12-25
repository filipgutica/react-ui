import { Button, Checkbox, Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@filipgutica/react-ui'

export default function SheetDemo() {
  return (
    <Sheet>
      <SheetTrigger asChild><Button variant="secondary">Filters</Button></SheetTrigger>
      <SheetContent>
        <SheetHeader><SheetTitle>Filters</SheetTitle></SheetHeader>
        <SheetBody>
          <Checkbox defaultChecked>Open</Checkbox>
          <br />
          <Checkbox>Archived</Checkbox>
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
