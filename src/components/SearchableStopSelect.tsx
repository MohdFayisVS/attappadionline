import React, { useId, useRef, useState } from "react";
import { ChevronDown, Search, Check } from "lucide-react";
import { filterStopChoices, normalizeStopSearch, stopLabel, type StopChoice, type StopLanguage } from "../utils/stopSearch";

type Props = {
  id: string;
  stops: StopChoice[];
  value: string;
  onChange: (id: string) => void;
  lang: StopLanguage;
};

export default function SearchableStopSelect({ id, stops, value, onChange, lang }: Props) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const selected = stops.find(stop => stop.id === value);
  const results = filterStopChoices(stops, query);
  const activeIndex = Math.min(active, results.length - 1);
  const placeholder = lang === "ml" ? "സ്റ്റോപ്പ് തിരയുക" : lang === "ta" ? "நிறுத்தத்தைத் தேடுங்கள்" : "Search stop";
  const noResults = lang === "ml" ? "സ്റ്റോപ്പുകൾ കണ്ടെത്തിയില്ല" : lang === "ta" ? "நிறுத்தங்கள் கிடைக்கவில்லை" : "No matching stops";

  const begin = () => { setQuery(""); setActive(0); setOpen(true); };
  const close = () => { setOpen(false); setQuery(""); };
  const choose = (stop: StopChoice) => { onChange(stop.id); close(); inputRef.current?.blur(); };
  const move = (next: number) => {
    const index = Math.max(0, Math.min(next, results.length - 1));
    setActive(index);
    listRef.current?.children[index]?.scrollIntoView({ block: "nearest" });
  };

  return <div className="relative min-w-0" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
  }}>
    <div className="flex min-h-12 items-center rounded-lg border border-[#303030]/20 bg-white focus-within:border-[#8dc63f] focus-within:ring-2 focus-within:ring-[#8dc63f]/40">
      <Search className="ml-3 size-4 shrink-0 text-[#606060]" aria-hidden="true" />
      <input id={id} ref={inputRef} role="combobox" aria-expanded={open} aria-autocomplete="list"
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && activeIndex >= 0 ? listId + "-" + activeIndex : undefined}
        autoComplete="off" spellCheck={false} enterKeyHint="search"
        value={open ? query : selected ? stopLabel(selected, lang) : ""}
        placeholder={placeholder}
        onFocus={() => { if (!open) begin(); }}
        onClick={() => { if (!open) begin(); }}
        onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true); if (listRef.current) listRef.current.scrollTop = 0; }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) begin(); else move(activeIndex + (event.key === "ArrowDown" ? 1 : -1));
          } else if (event.key === "Enter" && open) {
            event.preventDefault(); if (activeIndex >= 0) choose(results[activeIndex]);
          } else if (event.key === "Escape" && open) {
            event.preventDefault(); close(); inputRef.current?.blur();
          }
        }}
        className="w-full min-w-0 rounded-lg bg-transparent px-2 py-3 text-[16px] font-bold leading-snug text-[#202020] outline-none placeholder:font-medium placeholder:text-slate-500" />
      <button type="button" tabIndex={-1} aria-label={placeholder} aria-expanded={open}
        onMouseDown={event => event.preventDefault()}
        onClick={() => { if (open) { close(); inputRef.current?.blur(); } else { begin(); inputRef.current?.focus(); } }}
        className="grid min-h-12 w-11 shrink-0 place-items-center rounded-r-lg text-[#303030]">
        <ChevronDown className={"size-5 transition-transform " + (open ? "rotate-180" : "")} aria-hidden="true" />
      </button>
    </div>
    {open && <div className="relative z-30 mt-1 rounded-lg border border-[#303030]/15 bg-white shadow-lg">
      <ul id={listId} ref={listRef} role="listbox" aria-label={placeholder} className="max-h-64 overflow-y-auto overscroll-contain p-1">
        {results.map((stop, index) => {
          const primary = stopLabel(stop, lang);
          const key = normalizeStopSearch(query);
          const alternate = key && !normalizeStopSearch(primary).includes(key)
            ? [stop.en, stop.ml, stop.ta].find(name => name && name !== primary && normalizeStopSearch(name).includes(key)) : undefined;
          return <li id={listId + "-" + index} key={stop.id} role="option" aria-selected={stop.id === value}
            onMouseDown={event => event.preventDefault()} onMouseEnter={() => setActive(index)} onClick={() => choose(stop)}
            className={"flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-[15px] leading-snug text-[#202020] " +
              (index === activeIndex ? "bg-[#eaf5d8]" : "hover:bg-[#f5faed]")}>
            <span className="min-w-0 break-words font-bold">{primary}{alternate && <span className="block text-xs font-normal text-[#505050]">{alternate}</span>}</span>
            {stop.id === value && <Check className="size-4 shrink-0" aria-hidden="true" />}
          </li>;
        })}
      </ul>
      {!results.length && <p role="status" className="px-3 py-3 text-sm text-slate-600">{noResults}</p>}
    </div>}
  </div>;
}
