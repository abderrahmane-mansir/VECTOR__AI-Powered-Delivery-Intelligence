import { memo, useEffect, useRef } from "react";
import { flat } from "./flat";
import { key, type Camera } from "./geo";
import { useSim } from "./simulation";
export const controls: { current: Camera | null } = { current: null };
export const City = memo(function City() {
  const node = useRef<HTMLDivElement>(null);
  const satellite = useSim((s) => s.satellite);
  useEffect(() => {
    const el = node.current!;
    let disposed = false,
      switched = false;
    function fallback() {
      if (disposed || switched) return;
      switched = true;
      controls.current?.destroy();
      el.replaceChildren();
      el.dataset.engine = "canvas";
      controls.current = flat(el);
    }
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) fallback();
    else {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      import("./gpu")
        .then(({ gpu }) => {
          if (disposed) return;
          el.dataset.engine = "webgl";
          controls.current = gpu(el, () => queueMicrotask(fallback));
        })
        .catch(fallback);
    }
    return () => {
      disposed = true;
      controls.current?.destroy();
      controls.current = null;
    };
  }, []);
  return (
    <>
      <div className="atlas" ref={node} />
      <div className="shade" />
      {key && satellite && (
        <a
          className="mtLogo"
          href="https://www.maptiler.com/"
          target="_blank"
          rel="noreferrer"
        >
          <img
            alt="MapTiler"
            src="https://api.maptiler.com/resources/logo.svg"
          />
        </a>
      )}
      <div className="credit">
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          © OpenStreetMap
        </a>
        {satellite && (
          <>
            {" "}
            · Contains modified Copernicus Sentinel data 2025
            {key && (
              <>
                {" "}
                ·{" "}
                <a
                  href="https://www.maptiler.com/copyright/"
                  target="_blank"
                  rel="noreferrer"
                >
                  © MapTiler
                </a>
              </>
            )}
          </>
        )}
      </div>
    </>
  );
});
