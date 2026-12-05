import { ExternalLink } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const REDACT_FACES_URL = 'https://redact-faces-4gx.pages.dev/'

export function RedactFacesPromo() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Lots of photos?</CardTitle>
        <CardDescription>
          Have lots of photos, with the same people in many of them? Try Redact
          Faces. It groups each person&apos;s face so you name them once, then
          redacts the whole batch.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <a
          href={REDACT_FACES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Open Redact Faces
          <ExternalLink className="size-3.5" />
        </a>
      </CardContent>
    </Card>
  )
}
