"use client";

import { useState } from "react";
import { FilterTabs } from "./filter-tabs";
import { LiveBuilds } from "./live-builds";

export function BuildsBrowser() {
  const [category, setCategory] = useState("All");

  return (
    <>
      <div className="builds-filters">
        <FilterTabs value={category} onChange={setCategory} />
        <span className="label">
          {category === "All" ? "Live builds" : category}
        </span>
      </div>
      <LiveBuilds category={category} />
    </>
  );
}
