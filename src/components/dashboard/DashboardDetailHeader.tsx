import Link from "next/link";
import { OVERVIEW_BACK_LABEL } from "./shared/boardSummary";

/** Back link shown above a single-category dashboard detail view. */
export function DashboardDetailHeader() {
  return (
    <header className="np-dashDetailHead">
      <Link
        href="/"
        className="np-dashBack"
        un-text="[0.875rem] np-green"
        un-underline="~ offset-2"
        un-hover="text-np-green-deep"
        un-focus-visible="outline-2 outline-np-green outline-offset-2 rounded-[2px]"
      >
        {OVERVIEW_BACK_LABEL}
      </Link>
    </header>
  );
}
