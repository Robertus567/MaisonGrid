import { lazy, Suspense } from "react";
import type { ModelKind } from "./Models";

/* Model 3D kecil dimuat belakangan supaya library 3D tidak menahan tampilan pertama halaman. */
const Real = lazy(() => import("./Models").then((m) => ({ default: m.Showcase })));

export function Showcase(props: { kind: ModelKind; className?: string; zoom?: number }) {
  return (
    <Suspense fallback={<div className={props.className} aria-hidden />}>
      <Real {...props} />
    </Suspense>
  );
}
