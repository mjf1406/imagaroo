import { Link, createFileRoute } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { HERO_TOOL_IDS, TOOLS, toolById } from '@/lib/tools'
import type { Tool } from '@/lib/tools'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/')({
  component: HomePage,
})

const fanLinkClass =
  'rounded-lg outline-none transition-transform hover:z-20 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

const STEPS = [
  {
    title: 'Add images',
    body: 'Drop one image or a whole batch. Files stay in this browser.',
  },
  {
    title: 'Use any tool',
    body: 'Convert, crop, remove the background, redact, resize, spotlight, or print a poster.',
  },
  {
    title: 'Download',
    body: 'Apply a step, then run another on the result. Download one file or a ZIP.',
  },
]

function SampleCard({
  accent,
  title,
  icon: Icon,
}: {
  accent: string
  title: string
  icon: LucideIcon
}) {
  return (
    <article className="flex w-[clamp(5.75rem,22vw,10.5rem)] flex-col gap-2 rounded-xl border border-border bg-card p-3 shadow-xl sm:p-4">
      <span className="h-1.5 w-8 rounded-full" style={{ background: accent }} />
      <Icon aria-hidden className="size-4" />
      <p className="text-sm font-semibold">{title}</p>
    </article>
  )
}

function ToolLink({ tool }: { tool: Tool }) {
  const Icon = tool.icon
  return (
    <Link
      to={tool.path}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className="h-1.5 w-10 rounded-full"
        style={{ background: tool.accent }}
      />
      <span className="flex items-center gap-2 text-lg font-semibold">
        <Icon aria-hidden className="size-4" />
        {tool.title}
      </span>
      <span className="text-sm text-muted-foreground">{tool.body}</span>
    </Link>
  )
}

function HomePage() {
  const fan = HERO_TOOL_IDS.map((id) => toolById(id))

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-10 sm:px-6 sm:py-14">
      <section className="relative overflow-hidden rounded-3xl border border-border bg-muted/40 px-5 py-10 sm:px-10 sm:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 size-64 rounded-full bg-[radial-gradient(circle,rgba(196,71,50,0.22),transparent_68%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 left-10 size-64 rounded-full bg-[radial-gradient(circle,rgba(61,108,181,0.18),transparent_70%)]"
        />
        <div className="relative grid items-center gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 max-w-xl flex-col gap-5">
            <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              All-in-one editor
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Every image tool in one place
            </h1>
            <p className="text-base text-muted-foreground">
              Run every tool on the same images. Each result becomes the input
              for the next step.
            </p>
            <div>
              <Button size="lg" asChild>
                <Link to="/transform">Open Transform</Link>
              </Button>
            </div>
          </div>
          <div className="mx-auto min-w-0">
            <div className="flex items-end justify-center px-1">
              {fan.map((tool, index) => (
                <Link
                  key={tool.id}
                  to="/transform"
                  className={cn(
                    fanLinkClass,
                    index === 0 && 'relative origin-bottom -rotate-6',
                    index === 1 && 'relative z-10 -mx-3 origin-bottom sm:-mx-4',
                    index === 2 && 'relative origin-bottom rotate-6',
                  )}
                >
                  <SampleCard
                    accent={tool.accent}
                    title={tool.title}
                    icon={tool.icon}
                  />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-2xl font-semibold">Single tools</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {TOOLS.map((tool) => (
            <ToolLink key={tool.id} tool={tool} />
          ))}
        </div>
      </section>

      <section>
        <ol className="grid gap-8 border-t border-border pt-8 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-muted-foreground">
                0{index + 1}
              </span>
              <h2 className="text-xl font-semibold">{step.title}</h2>
              <p className="text-sm text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
