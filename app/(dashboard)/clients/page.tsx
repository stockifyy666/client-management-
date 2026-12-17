import { Suspense } from "react";
import ClientsContent from "./ClientsContent";

export const instant = false;

function Loading() {
  return (
    <div className="p-8 flex items-center justify-center min-h-96">
      <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
    </div>
  );
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ClientsContent />
    </Suspense>
  );
}
