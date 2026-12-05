export function RedactPageHeader() {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-bold mb-2">Redact</h1>
      <p className="text-muted-foreground">
        Find faces or people on this device, then click a box to cover it.
        Photos stay on this computer. The first scan downloads a model, then
        reuses it.
      </p>
    </div>
  )
}
