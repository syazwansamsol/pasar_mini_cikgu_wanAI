import type { CatCoat, ShelfTypeId } from '../game/types';

export function CatAvatarSvg({
  coat,
  size = 56,
  className = '',
}: {
  coat: CatCoat;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Left & right ears */}
      <path
        d="M18 33 L15 11 C15 8 19 7 22 9 L35 20 Z"
        fill={coat.pattern === 'siamese' ? coat.secondaryHex : coat.bodyHex}
        stroke="#4A3228"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M62 33 L65 11 C65 8 61 7 58 9 L45 20 Z"
        fill={coat.pattern === 'siamese' || coat.pattern === 'split' ? coat.secondaryHex : coat.bodyHex}
        stroke="#4A3228"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Ear inner pink */}
      <path d="M21 27 L19 15 L30 22 Z" fill={coat.earInnerHex} />
      <path d="M59 27 L61 15 L50 22 Z" fill={coat.earInnerHex} />

      {/* Main head */}
      <ellipse
        cx="40"
        cy="45"
        rx="27"
        ry="23"
        fill={coat.bodyHex}
        stroke="#4A3228"
        strokeWidth="3.5"
      />

      {/* Coat patterns */}
      {coat.pattern === 'stripes' && (
        <g fill={coat.stripeHex}>
          <rect x="37.5" y="23.5" width="5" height="9" rx="2.5" />
          <rect x="30" y="25" width="4.5" height="7" rx="2.2" transform="rotate(-10 30 25)" />
          <rect x="45.5" y="25" width="4.5" height="7" rx="2.2" transform="rotate(10 45.5 25)" />
        </g>
      )}
      {coat.pattern === 'tuxedo' && (
        <path
          d="M22 54 Q40 42 58 54 Q52 67 40 67 Q28 67 22 54 Z"
          fill={coat.secondaryHex}
        />
      )}
      {coat.pattern === 'calico' && (
        <>
          <path d="M45 24 Q64 26 65 44 Q55 46 47 36 Z" fill={coat.secondaryHex} />
          <path d="M16 36 Q22 25 32 25 Q29 36 18 42 Z" fill={coat.stripeHex} />
        </>
      )}
      {coat.pattern === 'siamese' && (
        <ellipse cx="40" cy="49" rx="14" ry="10" fill={coat.secondaryHex} opacity="0.88" />
      )}
      {coat.pattern === 'split' && (
        <path
          d="M40 22 A27 23 0 0 1 67 45 A27 23 0 0 1 40 68 Z"
          fill={coat.secondaryHex}
        />
      )}

      {/* Happy closed eyes */}
      <path
        d="M24 44 Q28.5 38 33 44"
        stroke={coat.id === 'hitam' || coat.id === 'tuxedo' || coat.id === 'belang' ? '#FFF6EA' : '#4A3228'}
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M47 44 Q51.5 38 56 44"
        stroke={coat.id === 'hitam' || coat.id === 'tuxedo' ? '#FFF6EA' : '#4A3228'}
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Rosy cheeks */}
      <ellipse cx="22" cy="51" rx="5" ry="3.2" fill="#F8A1A4" opacity="0.78" />
      <ellipse cx="58" cy="51" rx="5" ry="3.2" fill="#F8A1A4" opacity="0.78" />

      {/* Cute nose & cat mouth */}
      <polygon points="37,48 43,48 40,51.5" fill="#EA7B86" />
      <path
        d="M34 53 Q37 56.5 40 53 Q43 56.5 46 53"
        stroke={coat.id === 'hitam' ? '#FFF6EA' : '#4A3228'}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function ShopEmblemSvg({ size = 76 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="44" fill="#CBEFF0" stroke="#FFFDF8" strokeWidth="5" />
      <circle cx="48" cy="48" r="41" stroke="#4D918D" strokeWidth="2.5" />
      {/* Mini loaf of bread + milk peeking out */}
      <rect x="20" y="34" width="14" height="24" rx="7" fill="#E39D52" stroke="#4A3228" strokeWidth="2.5" />
      <rect x="61" y="31" width="14" height="26" rx="3" fill="#FFFFFF" stroke="#4A3228" strokeWidth="2.5" />
      <rect x="61" y="38" width="14" height="10" fill="#5CB2E8" />
      {/* Cute cat peeking in center */}
      <path d="M35 34 L33 21 L43 27 Z" fill="#FFF1DE" stroke="#4A3228" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M61 34 L63 21 L53 27 Z" fill="#FFF1DE" stroke="#4A3228" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="48" cy="42" rx="16" ry="14" fill="#FFF1DE" stroke="#4A3228" strokeWidth="2.5" />
      <circle cx="42" cy="41" r="2.2" fill="#4A3228" />
      <circle cx="54" cy="41" r="2.2" fill="#4A3228" />
      <ellipse cx="38" cy="45" rx="3" ry="1.8" fill="#F8A1A4" />
      <ellipse cx="58" cy="45" rx="3" ry="1.8" fill="#F8A1A4" />
      <path d="M45 45 Q48 48 51 45" stroke="#4A3228" strokeWidth="2" strokeLinecap="round" />
      {/* Red shopping basket */}
      <path
        d="M17 54 L79 54 L72 78 C71 81 68 83 65 83 L31 83 C28 83 25 81 24 78 Z"
        fill="#EF6151"
        stroke="#4A3228"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <line x1="33" y1="60" x2="35" y2="77" stroke="#A63529" strokeWidth="3" strokeLinecap="round" />
      <line x1="48" y1="60" x2="48" y2="77" stroke="#A63529" strokeWidth="3" strokeLinecap="round" />
      <line x1="63" y1="60" x2="61" y2="77" stroke="#A63529" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function ProductIconSvg({
  productId,
  primaryColor,
  secondaryColor,
  shape,
  size = 56,
}: {
  productId: string;
  primaryColor: string;
  secondaryColor: string;
  shape: string;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {shape === 'can' && (
        <>
          <rect x="17" y="14" width="30" height="38" rx="6" fill={primaryColor} stroke="#4A3528" strokeWidth="2.8" />
          <ellipse cx="32" cy="14" rx="15" ry="5" fill="#DCE3EC" stroke="#4A3528" strokeWidth="2.6" />
          <rect x="17" y="25" width="30" height="16" fill={secondaryColor} stroke="#4A3528" strokeWidth="2" />
          <circle cx="27" cy="33" r="3" fill="#FFF7EB" />
          <circle cx="36" cy="34" r="3" fill="#FFF7EB" />
        </>
      )}
      {shape === 'bottle' && (
        <>
          <rect x="26" y="8" width="12" height="7" rx="2" fill={secondaryColor} stroke="#4A3528" strokeWidth="2.5" />
          <path
            d="M25 15 L39 15 L44 26 L44 53 C44 55.5 42 57 39 57 L25 57 C22 57 20 55.5 20 53 L20 26 Z"
            fill={primaryColor}
            stroke="#4A3528"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="20" y="31" width="24" height="14" fill={secondaryColor} />
        </>
      )}
      {shape === 'fruit' && (
        <>
          <path d="M32 18 C34 11 42 10 43 16 C38 18 35 19 32 18 Z" fill={secondaryColor} stroke="#4A3528" strokeWidth="2.2" />
          <path
            d="M32 21 C20 18 12 28 15 41 C17 51 25 56 32 53 C39 56 47 51 49 41 C52 28 44 18 32 21 Z"
            fill={primaryColor}
            stroke="#4A3528"
            strokeWidth="2.8"
          />
          <ellipse cx="24" cy="31" rx="3.5" ry="6" fill="#FFFFFF" opacity="0.35" transform="rotate(-15 24 31)" />
        </>
      )}
      {shape === 'pastry' && (
        <>
          <rect x="10" y="24" width="44" height="24" rx="12" fill={primaryColor} stroke="#4A3528" strokeWidth="2.8" />
          <path d="M21 25 L26 35 M32 24 L37 35 M43 26 L47 34" stroke={secondaryColor} strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
      {shape === 'box' && (
        <>
          <rect x="15" y="13" width="34" height="40" rx="5" fill={primaryColor} stroke="#4A3528" strokeWidth="2.8" />
          <rect x="15" y="23" width="34" height="16" fill={secondaryColor} stroke="#4A3528" strokeWidth="2" />
          <circle cx="32" cy="31" r="5" fill="#FFFDF8" />
        </>
      )}
      {shape === 'bag' && (
        <>
          <path
            d="M19 13 L45 13 L49 52 C49.3 54.5 47.4 56 45 56 L19 56 C16.6 56 14.7 54.5 15 52 Z"
            fill={primaryColor}
            stroke="#4A3528"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="19" y="10" width="26" height="6" rx="2.5" fill={secondaryColor} stroke="#4A3528" strokeWidth="2.5" />
          <rect x="22" y="25" width="20" height="18" rx="4" fill={secondaryColor} stroke="#4A3528" strokeWidth="2" />
          {productId === 'pasta' && (
            <path d="M26 31 L38 37 M38 31 L26 37" stroke="#E8534A" strokeWidth="3.2" strokeLinecap="round" />
          )}
          {productId === 'gula' && (
            <rect x="28" y="30" width="8" height="8" rx="1.5" fill="#FFFFFF" stroke="#4A3528" strokeWidth="1.8" />
          )}
        </>
      )}
    </svg>
  );
}

export function ShelfIconSvg({ typeId, size = 58 }: { typeId: ShelfTypeId; size?: number }) {
  const accent =
    typeId === 'wooden_shelf'
      ? '#6DB39B'
      : typeId === 'candy_stand'
        ? '#F48FB1'
        : typeId === 'wide_shelf'
          ? '#E59A5C'
          : typeId === 'fridge'
            ? '#7EC4FF'
            : typeId === 'produce_stand'
              ? '#8CC665'
              : '#D99B4E';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect x="12" y="10" width="40" height="46" rx="5" fill="#F4E3C9" stroke="#4A3528" strokeWidth="2.6" />
      <rect x="10" y="8" width="44" height="9" rx="3" fill={accent} stroke="#4A3528" strokeWidth="2.4" />
      <rect x="14" y="24" width="36" height="4" fill="#D5A36A" />
      <rect x="14" y="37" width="36" height="4" fill="#D5A36A" />
      <rect x="14" y="50" width="36" height="5" fill={accent} />
      {/* Mini colorful stocked goods inside icon */}
      <rect x="18" y="18" width="6" height="6" rx="1.5" fill="#EF6151" />
      <rect x="27" y="18" width="6" height="6" rx="1.5" fill="#F4BE3B" />
      <rect x="36" y="18" width="6" height="6" rx="1.5" fill="#48B885" />
      <rect x="18" y="30" width="6" height="7" rx="1.5" fill="#4C9BE0" />
      <rect x="27" y="30" width="6" height="7" rx="1.5" fill="#F06454" />
      <rect x="36" y="30" width="6" height="7" rx="1.5" fill="#9A7BE8" />
    </svg>
  );
}

export function CashRegisterIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="25" y="7" width="14" height="10" rx="2.5" fill="#63C794" stroke="#4A3528" strokeWidth="2.4" />
      <path d="M10 21 L38 21 L42 33 L6 33 Z" fill="#F29B8E" stroke="#4A3528" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="6" y="33" width="36" height="9" rx="2.5" fill="#D65A4B" stroke="#4A3528" strokeWidth="2.5" />
      <circle cx="15" cy="27" r="2" fill="#FFF7EB" />
      <circle cx="22" cy="27" r="2" fill="#FFF7EB" />
      <circle cx="29" cy="27" r="2" fill="#FFF7EB" />
      <circle cx="37" cy="39" r="5" fill="#F6C945" stroke="#4A3528" strokeWidth="2" />
    </svg>
  );
}

export function TruckIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="5" y="13" width="24" height="20" rx="3" fill="#F7C768" stroke="#4A3528" strokeWidth="2.5" />
      <path d="M29 19 L39 19 L43 26 L43 33 L29 33 Z" fill="#F06454" stroke="#4A3528" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="32" y="22" width="7" height="5" rx="1" fill="#CBEFF7" />
      <circle cx="14" cy="35" r="5" fill="#4A3F3B" stroke="#FFF7EB" strokeWidth="2" />
      <circle cx="36" cy="35" r="5" fill="#4A3F3B" stroke="#FFF7EB" strokeWidth="2" />
    </svg>
  );
}

export function NotebookIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="11" y="7" width="28" height="34" rx="4" fill="#9E7CE8" stroke="#4A3528" strokeWidth="2.5" />
      <rect x="11" y="7" width="6" height="34" rx="2" fill="#7856C4" stroke="#4A3528" strokeWidth="2.2" />
      <path
        d="M27 29 C22 25 20 20 23.5 18 C25.5 17 27 19 27 20 C27 19 28.5 17 30.5 18 C34 20 32 25 27 29 Z"
        fill="#FF8A80"
        stroke="#4A3528"
        strokeWidth="2"
      />
    </svg>
  );
}

export function MalletIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="11" y="13" width="20" height="11" rx="4" transform="rotate(-35 11 13)" fill="#9BA6B8" stroke="#4A3528" strokeWidth="2.5" />
      <rect x="23" y="21" width="7" height="21" rx="3" transform="rotate(-35 23 21)" fill="#D99B58" stroke="#4A3528" strokeWidth="2.5" />
    </svg>
  );
}

export function CoinIcon({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="15" fill="#F8C842" stroke="#A66D14" strokeWidth="2.5" />
      <circle cx="18" cy="18" r="11" fill="#FFE27A" stroke="#D99B1E" strokeWidth="1.8" />
      <path
        d="M18 11 L20.2 15.6 L25.2 16.3 L21.6 19.8 L22.4 24.8 L18 22.4 L13.6 24.8 L14.4 19.8 L10.8 16.3 L15.8 15.6 Z"
        fill="#E5A21E"
      />
    </svg>
  );
}

export function StarLevelIcon({ level, size = 38 }: { level: number; size?: number }) {
  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <path
          d="M22 3 L27.6 14.4 L40 16.2 L31 25 L33.2 37.4 L22 31.5 L10.8 37.4 L13 25 L4 16.2 L16.4 14.4 Z"
          fill="#F9C946"
          stroke="#8C5912"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
      <span className="absolute font-display font-bold text-sm text-white text-outline-dark tabular-nums leading-none mt-0.5">
        {level}
      </span>
    </div>
  );
}
