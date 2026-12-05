import { TOOLS } from '@/lib/tools'
import type { ToolId } from '@/lib/tools'
import { cn } from '@/lib/utils'

export function ToolTabs({
  value,
  onChange,
}: {
  value: ToolId
  onChange: (id: ToolId) => void
}) {
  return (
    <div className="flex gap-1 overflow-x-auto" role="tablist">
      {TOOLS.map((tool) => {
        const Icon = tool.icon
        const selected = tool.id === value
        return (
          <button
            key={tool.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tool.id)}
            className={cn(
              'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap',
              selected
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon className="size-4" />
            {tool.title}
          </button>
        )
      })}
    </div>
  )
}
