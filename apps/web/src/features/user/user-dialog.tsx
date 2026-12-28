import { AdminDialog, type AdminDialogProps } from "#feat/admin/admin-dialog.tsx";
import { useUserChange, type UserChange } from "./use-user-change.ts";

export function UserDialog(props: AdminDialogProps<UserChange>) {
  const mutation = useUserChange();
  return <AdminDialog {...props} mutation={mutation} />;
}
