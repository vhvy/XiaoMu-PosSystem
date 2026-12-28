import { AdminDialog, type AdminDialogProps } from "#feat/admin/admin-dialog.tsx";
import { useRoleChange, type RoleChange } from "./use-role-change.ts";

export function RoleDialog(props: AdminDialogProps<RoleChange>) {
  const mutation = useRoleChange();
  return <AdminDialog {...props} mutation={mutation} />;
}
