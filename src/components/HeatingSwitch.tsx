interface Props {
  checked: boolean
  onChange: (checked: boolean) => void
}

export function HeatingSwitch({ checked, onChange }: Props) {
  return (
    <div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-describedby="heating-note"
          className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-muted bg-white before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-muted checked:border-holds-ink checked:bg-holds-ink checked:before:translate-x-5 checked:before:bg-white"
        />
        Let the resistor heat up
      </label>
      <p id="heating-note" className="mt-1 text-sm text-muted">
        Simplified model: resistance rises 0.2% for each watt of heat. The slider then sets the cold resistance.
      </p>
    </div>
  )
}
