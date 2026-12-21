import { Loader2 } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-muted-foreground flex items-center gap-2 text-sm">
        <Loader2 className="text-primary h-5 w-5 animate-spin" aria-hidden="true" />
        <span>Loading...</span>
      </div>
    </div>
  );
}
