"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";

type TrainOption = {
  train_code: string;
  name_bn: string;
  name_en: string;
  origin_name: string;
  destination_name: string;
};

function normalizeSearchText(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)))
    .toLocaleLowerCase()
    .replace(/\\s+/g, " ")
    .trim();
}

export default function TrainQuickSearch({ trains }: { trains: TrainOption[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const matches = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return [];
    return trains.filter((train) =>
      [train.train_code, train.name_bn, train.name_en].some((value) =>
        normalizeSearchText(value).includes(q)
      )
    ).slice(0, 7);
  }, [query, trains]);

  function go(train: TrainOption) {
    setOpen(false);
    router.push(`/trains/${encodeURIComponent(train.train_code)}`);
  }

  function submit() {
    const q = normalizeSearchText(query);
    if (!q) return;
    const exact = trains.find((train) =>
      [train.train_code, train.name_bn, train.name_en].some(
        (value) => normalizeSearchText(value) === q
      )
    );
    if (exact) go(exact);
    else if (matches.length === 1) go(matches[0]);
    else if (matches.length > 1) {
      setOpen(true);
      setActiveIndex(0);
    } else setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" && matches.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index + 1) % matches.length);
      return;
    }
    if (event.key === "ArrowUp" && matches.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index - 1 + matches.length) % matches.length);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (open && matches[activeIndex]) go(matches[activeIndex]);
      else submit();
    }
  }

  return (
    <div className="train-quick-search">
      <label className="quick-search-label" htmlFor="home-train-search">ট্রেনের নাম অথবা নম্বর লিখুন</label>
      <div className="quick-search-control">
        <span aria-hidden="true">⌕</span>
        <input
          id="home-train-search"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); setActiveIndex(0); }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="যেমন: রংপুর এক্সপ্রেস অথবা ৭৭১"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && matches.length > 0}
          aria-controls="train-quick-results"
          aria-activedescendant={open && matches[activeIndex] ? `train-result-${matches[activeIndex].train_code}` : undefined}
        />
        <button type="button" onClick={submit} disabled={!query.trim()}>খুঁজুন</button>
      </div>
      {open && query.trim() ? (
        <div className="quick-search-results" id="train-quick-results" role="listbox">
          {matches.length ? matches.map((train, index) => (
            <button
              type="button"
              role="option"
              id={`train-result-${train.train_code}`}
              aria-selected={index === activeIndex}
              className={index === activeIndex ? "active" : undefined}
              key={train.train_code}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => go(train)}
            >
              <span className="quick-result-icon">🚆</span>
              <span className="quick-result-main"><strong>{train.name_bn}</strong><small>{train.name_en} · {train.train_code}</small></span>
              <span className="quick-result-route">{train.origin_name} → {train.destination_name}</span>
              <span className="quick-result-arrow">›</span>
            </button>
          )) : <p>এই নামে ট্রেন পাওয়া যায়নি। বানান বা নম্বর যাচাই করুন।</p>}
        </div>
      ) : null}
      <p className="quick-search-hint">নাম বা নম্বর লিখুন, তালিকা থেকে ট্রেনটি বেছে নিলেই বিস্তারিত খুলবে।</p>
    </div>
  );
}
