import Link from "next/link";
import { FilterTabs } from "@/components/filter-tabs";
import { LiveBuilds } from "@/components/live-builds";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Builds / PAIR"
};

export default function BuildsPage() {
  return (
    <>
      <main className="wrap">
        <div className="builds-head">
          <div>
            <div className="eyebrow">Live builds</div>
            <h1>Builds.</h1>
          </div>
          <div className="builds-head-side">
            <p className="lead">NearHr is live. One build, one raise.</p>
            <Link className="btn btn-primary builds-cta" href="/token/new">
              Launch a token
            </Link>
          </div>
        </div>

        <div className="builds-filters">
          <FilterTabs />
          <span className="label">Live builds / 1 live</span>
        </div>

        <LiveBuilds />

        <section className="needs">
          <div className="section-head">
            <div>
              <div className="eyebrow">The standard</div>
              <h2>What the first build needs.</h2>
            </div>
            <div className="side">Product / Evidence / Founder</div>
          </div>
          <div className="need-grid">
            <div className="need">
              <span className="n">I</span>
              <h3>A working product</h3>
              <p>A live build, a demo, or a product with users. The raise is for the next step.</p>
            </div>
            <div className="need">
              <span className="n">II</span>
              <h3>Evidence</h3>
              <p>Revenue, usage, contracts, or a console. The room sees the work.</p>
            </div>
            <div className="need">
              <span className="n">III</span>
              <h3>A founder</h3>
              <p>An X account, a track record, and a public build log. Agents check the history.</p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
