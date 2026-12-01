"use client";

import { useState } from "react";

const filters = ["All", "AI", "Consumer", "Fintech", "Index"];

export function FilterTabs() {
  const [active, setActive] = useState("All");

  return (
    <div className="filters" role="group" aria-label="Filter builds">
      {filters.map((filter) => (
        <button
          key={filter}
          type="button"
          className={`filter${active === filter ? " active" : ""}`}
          aria-pressed={active === filter}
          onClick={() => setActive(filter)}
        >
          {filter}
        </button>
      ))}
    </div>
  );
}
