import { indianStates, upCities, UP } from "@/data/locations";
import { useLang } from "@/lib/use-lang";

/** State + optional city filter; city list for Uttar Pradesh, free text elsewhere. */
export function LocationFilter({
  state,
  city,
  onChange,
}: {
  state: string;
  city: string;
  onChange: (next: { state: string; city: string }) => void;
}) {
  const { lang } = useLang();
  const hi = lang === "hi";
  const field = "h-10 min-w-0 border border-rule bg-background px-3 text-sm";
  return (
    <div className="mb-6 grid gap-3 border-y border-rule py-3 sm:flex sm:items-end">
      <label className="grid gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {hi ? "राज्य" : "State"}
        <select
          className={field}
          value={state}
          onChange={(e) => onChange({ state: e.target.value, city: "" })}
        >
          <option value="">{hi ? "सभी राज्य" : "All states"}</option>
          {indianStates.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      {state && (
        <label className="grid gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {hi ? "शहर" : "City"}
          {state === UP ? (
            <select
              className={field}
              value={city}
              onChange={(e) => onChange({ state, city: e.target.value })}
            >
              <option value="">{hi ? "सभी शहर" : "All cities"}</option>
              {upCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            <input
              className={field}
              defaultValue={city}
              key={state}
              placeholder={hi ? "शहर का नाम" : "City name"}
              onKeyDown={(e) => {
                if (e.key === "Enter") onChange({ state, city: e.currentTarget.value.trim() });
              }}
              onBlur={(e) => {
                if (e.currentTarget.value.trim() !== city)
                  onChange({ state, city: e.currentTarget.value.trim() });
              }}
            />
          )}
        </label>
      )}
      {state && (
        <button
          type="button"
          className="h-10 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          onClick={() => onChange({ state: "", city: "" })}
        >
          {hi ? "फ़िल्टर हटाएँ" : "Clear filter"}
        </button>
      )}
    </div>
  );
}
