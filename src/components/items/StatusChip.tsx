import type { ItemStatus } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/ui/labels";

const STATUS_CLASS: Record<ItemStatus, string> = {
  open: "np-chipOpen",
  approved: "np-chipApproved",
  rejected: "np-chipRejected",
  replied: "np-chipReplied",
  done: "np-chipDone",
  withdrawn: "np-chipWithdrawn",
};

export function StatusChip({ status }: { status: ItemStatus }) {
  return (
    <span className={`${"np-chip"} ${STATUS_CLASS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function ProjectChip({ project }: { project: string }) {
  if (!project) return null;
  return <span className={`${"np-chip"} ${"np-chipProject"}`}>{project}</span>;
}

export function WarnChip({ children }: { children: React.ReactNode }) {
  return <span className={`${"np-chip"} ${"np-chipWarn"}`}>{children}</span>;
}

export function ReadChip({ read }: { read: boolean }) {
  return (
    <span className={`${"np-chip"} ${"np-chipRead"}`}>
      {read ? "已读取" : "待专员读取"}
    </span>
  );
}
