import { useEffect, useRef, useState } from "react";

function normalizeCalLink(raw: string): string {
  // Cloud providers sometimes store quoted env values; strip wrapper quotes safely.
  return raw.trim().replace(/^['"]+|['"]+$/g, "").trim();
}

function buildCalUrl(calLink: string): string {
  const trimmed = normalizeCalLink(calLink);
  return trimmed.startsWith("http")
    ? trimmed.replace(/\/$/, "")
    : `https://cal.com/${trimmed.replace(/^\//, "")}`;
}

function buildEmbedUrl(calLink: string): string {
  const base = buildCalUrl(calLink);
  const hasQuery = base.includes("?");
  return `${base}${hasQuery ? "&" : "?"}embed=true`;
}

const MOBILE_MEDIA = "(max-width: 767px)";
const CAL_LOAD_TIMEOUT_MS = 5000;

/** Height Cal.com sends for the embedded document; keep in sync with their embed iframe messaging. */
function calDimensionHeight(payload: unknown): number | null {
  if (typeof payload !== "object" || payload === null) return null;
  const o = payload as Record<string, unknown>;
  if (o.originator !== "CAL" || o.type !== "__dimensionChanged") return null;
  const data = o.data;
  if (typeof data !== "object" || data === null) return null;
  const h = (data as Record<string, unknown>).iframeHeight;
  if (typeof h !== "number" || !Number.isFinite(h) || h < 1) return null;
  return Math.ceil(h);
}

type CalEmbedProps = {
  calLink?: string;
};

export function CalEmbed({ calLink: providedCalLink }: CalEmbedProps = {}) {
  const calLink = normalizeCalLink(
    providedCalLink ?? import.meta.env.VITE_CAL_LINK ?? "",
  );
  const schedulerUrl = calLink ? buildCalUrl(calLink) : "";
  const src = calLink ? buildEmbedUrl(calLink) : "";
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const [mobileHeightPx, setMobileHeightPx] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(src));
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_MEDIA);
    const apply = () => setIsNarrow(mql.matches);
    apply();
    mql.addEventListener("change", apply);
    return () => mql.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!isNarrow) {
      setMobileHeightPx(null);
      return;
    }

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const h = calDimensionHeight(event.data);
      if (h === null) return;
      // Small buffer avoids 1px clipping from rounding/theme borders inside Cal.
      setMobileHeightPx(h + 2);
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isNarrow]);

  useEffect(() => {
    if (!src) return;

    // The iframe can finish before React hydrates the prerendered document.
    const timeout = window.setTimeout(
      () => setIsLoading(false),
      CAL_LOAD_TIMEOUT_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [src]);

  if (!src) {
    return (
      <div className="cal-placeholder card">
        <p>
          Set <code>VITE_CAL_LINK</code> in a <code>.env</code> file (see <code>.env.example</code>). Use
          your Cal.com path, for example{" "}
          <code>yourusername/discovery-call</code> or a full <code>https://cal.com/…</code> URL.
        </p>
        <p style={{ marginTop: "1rem" }}>
          Connect Stripe in your Cal.com dashboard for paid event types; payments run through Cal, not on this
          site.
        </p>
        <p style={{ marginTop: "1rem" }}>
          If you need help scheduling flight instruction near N57, email{" "}
          <a href="mailto:info@flogausaviation.com">info@flogausaviation.com</a>{" "}
          or call <a href="tel:+13023795071">+1 (302) 379-5071</a>.
        </p>
      </div>
    );
  }

  return (
    <div className="cal-embed-wrap">
      <div className="cal-embed__bar">
        <p>Availability and payment are handled securely through Cal.com.</p>
        <a
          className="cal-embed__link"
          href={schedulerUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open scheduler
        </a>
      </div>
      <div className="cal-embed__frame">
        {isLoading || hasError ? (
          <div
            className={`cal-embed__loading${hasError ? " cal-embed__loading--error" : ""}`}
            role="status"
            aria-live="polite"
          >
            <span className="cal-embed__loading-mark" aria-hidden="true" />
            <span>
              {hasError
                ? "The scheduler could not load. Use the link above to continue."
                : "Loading available times..."}
            </span>
          </div>
        ) : null}
        <iframe
          ref={iframeRef}
          title="Schedule with Flogaus Aviation - Cal.com"
          src={src}
          allow="payment *"
          loading="eager"
          scrolling={isNarrow ? "no" : undefined}
          onLoad={() => {
            setIsLoading(false);
            setHasError(false);
          }}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          style={
            isNarrow && mobileHeightPx != null
              ? { height: `${mobileHeightPx}px` }
              : undefined
          }
        />
      </div>
    </div>
  );
}
