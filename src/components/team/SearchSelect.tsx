"use client";

import { useId, useMemo, useRef, useState } from "react";

/** `keywords`: extra words that should find this option, e.g. "fridge" for Refrigerator. */
export type SearchOption = { value: string; label: string; group?: string; keywords?: string };

type Props = {
  label: string;
  options: SearchOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
};

/** Lowercase letters and digits only, so "dw" matches "D/W" and "subzero" matches "Sub-Zero". */
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * A dropdown you can type into. Matches any part of the option or its group
 * (typing "dw" finds "D/W · Dishwasher", "beth" finds Bethesda). Arrow keys
 * move, Enter picks, Escape closes.
 */
export default function SearchSelect({ label, options, value, onChange, disabled, placeholder }: Props) {
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = squash(query ?? "");
    if (!q) return options;
    // A ZIP code anywhere in what was typed or pasted (a full address works too).
    const zip = (query ?? "").match(/\b(\d{5})(?:-\d{4})?\b/)?.[1];
    if (zip) {
      const byZip = options.filter((o) => (o.keywords ?? "").split(/\s+/).includes(zip));
      if (byZip.length) return byZip;
    }
    const scored = options
      .map((o) => {
        const lab = squash(o.label);
        const grp = squash(o.group ?? "");
        const extra = squash(o.keywords ?? "");
        const words = o.label.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
        let score = -1;
        if (lab.startsWith(q)) score = 0;
        else if (words.some((w) => w.startsWith((query ?? "").toLowerCase().trim()))) score = 1;
        else if (lab.includes(q)) score = 2;
        else if (extra.includes(q)) score = 2;
        else if (grp.includes(q)) score = 3;
        return { o, score };
      })
      .filter((x) => x.score >= 0);
    return scored.sort((a, b) => a.score - b.score).map((x) => x.o);
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery(null);
  };
  const pick = (o: SearchOption) => {
    onChange(o.value);
    close();
    inputRef.current?.blur();
  };

  const showGroups = !query;

  return (
    <div className="relative grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-gray-900">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && filtered[active] ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        disabled={disabled}
        placeholder={placeholder ?? "Type to search"}
        value={query ?? selected?.label ?? ""}
        onFocus={(e) => {
          setOpen(true);
          setActive(Math.max(0, options.findIndex((o) => o.value === value)));
          e.currentTarget.select();
        }}
        onBlur={close}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(i + 1, filtered.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (open && filtered[active]) pick(filtered[active]);
          } else if (e.key === "Escape") {
            close();
          }
        }}
        className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#002D72] disabled:bg-gray-100 disabled:text-gray-500"
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
        >
          {filtered.length === 0 && <li className="px-3 py-2 text-sm text-gray-500">No match. Try fewer letters.</li>}
          {filtered.map((o, i) => {
            const header = showGroups && o.group && o.group !== filtered[i - 1]?.group;
            return (
              <li key={o.value} role="presentation">
                {header && (
                  <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{o.group}</div>
                )}
                <div
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={o.value === value}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(o)}
                  className={`cursor-pointer px-3 py-2 text-base ${i === active ? "bg-[#F4F7FF] text-[#002D72]" : "text-gray-900"} ${
                    o.value === value ? "font-semibold" : ""
                  }`}
                >
                  {o.label}
                  {!showGroups && o.group ? <span className="ml-2 text-xs text-gray-500">{o.group}</span> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
