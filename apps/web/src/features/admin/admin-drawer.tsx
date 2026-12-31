import type { UseMutationResult } from "@tanstack/react-query";
import { AdminDialog, type AdminDialogProps } from "./admin-dialog.tsx";

export function AdminDrawer<T>(props: Omit<AdminDialogProps<T>, "wide"> & { mutation: UseMutationResult<void, Error, T> }) {
  return <AdminDialog {...props} drawer />;
}
