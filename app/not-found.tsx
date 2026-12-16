import Link from "next/link";
import { Icon } from "@/components/ui";

export default function NotFound() {
  return (
    <section className="band first nf">
      <div className="wrap">
        <h1>That page isn&apos;t in the atlas.</h1>
        <p>The link may be old, or the trend may have a new name this year.</p>
        <div className="lacts"><Link className="btn solid" href="/">Find what 2027 means for you <Icon.arrow /></Link><Link className="btn" href="/2027">See the 2027 chart</Link></div>
      </div>
    </section>
  );
}
