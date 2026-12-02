/**
 * Símbolo do Vulnera: o V em traço único, com a farpa no braço interno.
 * Mesma geometria do `VulneraMark` do app mobile (conferida contra
 * `assets/landing/vulnera-logo.png` em 2026-12-01); a cor vem
 * de `currentColor` para seguir o tema. O favicon (`public/favicon.svg`) e o
 * banner do README (`docs/assets/readme/gerar_svgs.py`) usam o mesmo desenho.
 */
export const LOGO_VIEWBOX = "0 0 342 379";
export const LOGO_PATH = "M0 14L24 25L167 339L307 37L261 56L167 253L70 45L147 74L102 69L167 211L247 40L342 0L167 379Z";

export function VulneraLogo({ className }: { className?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} className={className} fill="currentColor" aria-hidden="true" focusable="false">
      <path d={LOGO_PATH} />
    </svg>
  );
}
