import type { Metadata } from "next";
import { SourcesList } from "@/components/sources";
import { NS, NS26 } from "@/lib/data";

export const metadata: Metadata = { title: "The reports", description: `Every report behind the atlas: ${NS} for 2027 and ${NS26} for 2026.` };

export default function Page() {
  return (
    <section className="band first" aria-labelledby="h-src">
      <div className="wrap">
        <div className="head">
          <h1 id="h-src">The reports</h1>
          <p>Every trend links back to these. <b>{NS} reports for 2027</b> and <b>{NS26} for 2026</b>, from consultancies, banks, agencies, platforms reading their own data, independent writers and public bodies.</p>
        </div>
        <SourcesList />
      </div>
    </section>
  );
}
