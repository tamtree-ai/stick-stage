/**
 * Holds a skit's render until the figure packs it names are imported (`loadPack`), the way Remotion
 * holds for any async data: `delayRender` in the first render, state flips once the code is in. A
 * loading gate, not animation, so it lives in the app (the engine has no state hooks). A pack that
 * fails to load cancels the render with the reason, never a silent blank figure.
 */
import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { isPackLoaded, loadPack, type ResolvedPack } from "../../engine";

export const PackGate: React.FC<{ packs?: readonly ResolvedPack[]; children: React.ReactNode }> = ({
  packs,
  children,
}) => {
  const [handle] = useState(() => {
    const need = (packs ?? []).filter((p) => !isPackLoaded(p.ref));
    return need.length
      ? delayRender(`figure packs ${need.map((p) => p.ref).join(", ")}`)
      : undefined;
  });
  const [ready, setReady] = useState(handle === undefined);
  useEffect(() => {
    if (handle === undefined) return;
    Promise.all((packs ?? []).map(loadPack)).then(
      () => {
        setReady(true);
        continueRender(handle);
      },
      (e: unknown) => cancelRender(e instanceof Error ? e : new Error(String(e))),
    );
  }, [handle, packs]);
  return ready ? <>{children}</> : null;
};
