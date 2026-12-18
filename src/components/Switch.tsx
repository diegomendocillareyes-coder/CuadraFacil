interface Props {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}

export function Switch({ checked, onChange, label }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-base font-semibold"
    >
      <span>{label}</span>
      <span className={`relative h-8 w-14 rounded-full transition ${checked ? 'bg-efectivo' : 'bg-slate-300'}`}>
        <span
          className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${checked ? 'left-7' : 'left-1'}`}
        />
      </span>
    </button>
  )
}
