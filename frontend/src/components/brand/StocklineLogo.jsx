const SYMBOL_SIZES = {
  sm: 28,
  md: 36,
  lg: 44,
  xl: 56,
};

const TEXT_SIZES = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-xl",
  xl: "text-2xl",
};

const THEME_CONFIG = {
  light: {
    tileFill: "#2563EB",
    stroke: "#FFFFFF",
    amberFill: "#F59E0B",
    wordmarkClass: "text-[#1F2937] dark:text-[#F1F5F9]",
    subtitleClass: "text-[#64748B] dark:text-[#B6C6E0]",
  },
  dark: {
    tileFill: "#2563EB",
    stroke: "#FFFFFF",
    amberFill: "#F59E0B",
    wordmarkClass: "text-white",
    subtitleClass: "text-slate-400",
  },
  "on-blue": {
    tileFill: "#FFFFFF",
    stroke: "#2563EB",
    amberFill: "#F59E0B",
    wordmarkClass: "text-white",
    subtitleClass: "text-blue-100",
  },
  platform: {
    tileFill: "#6D28D9",
    stroke: "#FFFFFF",
    amberFill: "#F59E0B",
    wordmarkClass: "text-white",
    subtitleClass: "text-platform-400",
  },
};

/**
 * Logo officiel Stockline (charte graphique v1.0).
 *
 * Variantes :
 *   - "horizontal" : symbole + mot-symbole côte à côte (principal)
 *   - "vertical"   : symbole centré au-dessus du mot-symbole (secondaire / splash)
 *   - "symbol"     : icône seule (min 24px selon la charte)
 */
export function StocklineLogo({
  variant = "horizontal",
  theme = "light",
  size = "md",
  subtitle,
  animated = true,
  loading = false,
  continuous = false,
  className = "",
}) {
  const px = SYMBOL_SIZES[size] || SYMBOL_SIZES.md;
  const textSize = TEXT_SIZES[size] || TEXT_SIZES.md;
  const palette = THEME_CONFIG[theme] || THEME_CONFIG.light;

  const animClass = [
    animated ? "sl-logo-animated sl-logo-enter" : "",
    loading ? "sl-logo-loading" : "",
    continuous ? "sl-logo-continuous" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const symbolSvg = (
    <svg
      width={px}
      height={px}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 select-none"
    >
      <rect width="64" height="64" rx="15" fill={palette.tileFill} />
      <path
        className="sl-logo-s"
        d="M36 17H23a7.5 7.5 0 0 0 0 15h18a7.5 7.5 0 0 1 0 15H17"
        stroke={palette.stroke}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <rect
        className="sl-logo-box"
        x="43"
        y="12"
        width="10"
        height="10"
        rx="2.5"
        fill={palette.amberFill}
      />
    </svg>
  );

  if (variant === "symbol") {
    return (
      <span
        className={`inline-flex items-center justify-center ${animClass} ${className}`}
        aria-label="Stockline"
      >
        {symbolSvg}
      </span>
    );
  }

  if (variant === "vertical") {
    return (
      <div
        className={`inline-flex flex-col items-center gap-2.5 text-center ${animClass} ${className}`}
      >
        {symbolSvg}
        <div className="min-w-0">
          <span
            className={`block font-display font-bold tracking-tight leading-none ${textSize} ${palette.wordmarkClass}`}
          >
            Stockline
          </span>
          {subtitle ? (
            <span className={`mt-1 block truncate text-xs ${palette.subtitleClass}`}>
              {subtitle}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 ${animClass} ${className}`}>
      {symbolSvg}
      <div className="min-w-0">
        <span
          className={`block truncate font-display font-bold tracking-tight leading-tight ${textSize} ${palette.wordmarkClass}`}
        >
          Stockline
        </span>
        {subtitle ? (
          <span className={`block truncate text-xs ${palette.subtitleClass}`}>
            {subtitle}
          </span>
        ) : null}
      </div>
    </div>
  );
}
