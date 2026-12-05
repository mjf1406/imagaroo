import { OutlineColorSwatchPopover } from '@/routes/spotlight/-components/OutlineColorSwatchPopover'
import type {
  DetectionMode,
  RedactOutputFormat,
  RedactTarget,
} from '@/lib/face-redaction'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from '@/lib/utils'

function SegmentedChoice<T extends string>({
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: Array<{ value: T; label: string }>
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-3">
      <Label className="text-sm font-medium">{label}</Label>
      <RadioGroup
        value={value}
        onValueChange={(next) => onChange(next as T)}
        className="inline-flex w-full flex-wrap items-center gap-0.5 rounded-md border border-input bg-background p-0.5 shadow-sm"
        aria-label={label}
        disabled={disabled}
      >
        {options.map((option) => {
          const isSelected = value === option.value
          return (
            <label
              key={option.value}
              htmlFor={`redact-${label}-${option.value}`}
              className={cn(
                'relative flex h-8 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-sm px-2 text-xs font-medium',
                'hover:bg-accent hover:text-accent-foreground',
                'focus-within:outline-none focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1',
                isSelected && 'bg-accent text-accent-foreground shadow-sm',
                disabled && 'pointer-events-none opacity-50',
              )}
            >
              <RadioGroupItem
                value={option.value}
                id={`redact-${label}-${option.value}`}
                className="sr-only absolute"
              />
              {option.label}
            </label>
          )
        })}
      </RadioGroup>
    </div>
  )
}

interface RedactControlsProps {
  target: RedactTarget
  onTargetChange: (value: RedactTarget) => void
  detectionMode: DetectionMode
  onDetectionModeChange: (value: DetectionMode) => void
  padding: number
  onPaddingChange: (value: number) => void
  color: string
  onColorChange: (value: string) => void
  outputFormat: RedactOutputFormat
  onOutputFormatChange: (value: RedactOutputFormat) => void
  disabled?: boolean
}

export function RedactControls({
  target,
  onTargetChange,
  detectionMode,
  onDetectionModeChange,
  padding,
  onPaddingChange,
  color,
  onColorChange,
  outputFormat,
  onOutputFormatChange,
  disabled = false,
}: RedactControlsProps) {
  return (
    <div className="space-y-4">
      <SegmentedChoice
        label="Find"
        value={target}
        onChange={onTargetChange}
        disabled={disabled}
        options={[
          { value: 'faces', label: 'Faces' },
          { value: 'people', label: 'People' },
        ]}
      />
      <SegmentedChoice
        label="Scan"
        value={detectionMode}
        onChange={onDetectionModeChange}
        disabled={disabled || target === 'people'}
        options={[
          { value: 'fast', label: 'Fast' },
          { value: 'thorough', label: 'Thorough' },
        ]}
      />
      <p className="text-sm text-muted-foreground">
        {target === 'people'
          ? 'People mode outlines the whole body. Padding starts at zero, because those boxes are already large. Thorough applies to faces only.'
          : 'Thorough checks the photo in overlapping pieces, so small faces are easier to find. It takes longer.'}
      </p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="redact-padding" className="text-sm font-medium">
          Cover padding: {Math.round(padding * 100)}%
        </Label>
        <input
          id="redact-padding"
          type="range"
          min={0}
          max={100}
          value={Math.round(padding * 100)}
          disabled={disabled}
          onChange={(event) =>
            onPaddingChange(Number(event.target.value) / 100)
          }
          className="w-full accent-primary"
        />
        <p className="text-sm text-muted-foreground">
          Extra space around each box, so hair and a chin stay covered.
        </p>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="redact-color" className="text-sm font-medium">
          Cover color
        </Label>
        <OutlineColorSwatchPopover
          id="redact-color"
          value={color}
          onChange={onColorChange}
          swatchAriaLabel="Choose cover color"
          disabled={disabled}
        />
      </div>
      <SegmentedChoice
        label="Output"
        value={outputFormat}
        onChange={onOutputFormatChange}
        disabled={disabled}
        options={[
          { value: 'webp', label: 'WEBP' },
          { value: 'png', label: 'PNG' },
          { value: 'jpg', label: 'JPG' },
        ]}
      />
    </div>
  )
}
