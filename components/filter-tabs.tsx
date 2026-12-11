"use client";

import { useState } from "react";

const filters = ["All", "AI", "Consumer", "Fintech", "Index"];

export function FilterTabs({
  value,
  onChange
}: {
  value?: string;
  onChange?: (value: string) => void;
}) {
  const [internal, setInternal] = useState("All");
  const active = value ?? internal;

  function select(filter: string) {
    if (onChange) onChange(filter);
    else setInternal(filter);
  }

  return (
    <div className="filters" role="group" aria-label="Filter builds">
      {filters.map((filter) => (
        <button
          key={filter}
          type="button"
          className={`filter${active === filter ? " active" : ""}`}
          aria-pressed={active === filter}
          onClick={() => select(filter)}
        >
          {filter}
        </button>
      ))}
    </div>
  );
}
