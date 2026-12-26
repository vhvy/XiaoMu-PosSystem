import { useConfirmStore } from "#stores/confirm-store.ts";
import { ConfirmDialog } from "./ui/confirm-dialog.tsx";

export function ConfirmDialogHost() {
  const request = useConfirmStore(s => s.queue[0]);
  const finish = useConfirmStore(s => s.finish);

  if (!request) return null;

  return (
    <ConfirmDialog
      key={request.id}
      {...request.options}
      open
      onConfirm={() => finish(request, true)}
      onOpenChange={(open) => {
        if (!open) finish(request, false);
      }}
    />
  );
}
