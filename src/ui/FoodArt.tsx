import type { ArtKey } from "../domain/types";

/* Ilustrasi hidangan dilihat dari atas, digambar dengan bentuk sederhana dan palet makanan sungguhan.
   Setiap jenis punya komposisi sendiri supaya mudah dikenali di daftar menu dan layar dapur. */

const plate = (rim = "#EFE6D6", base = "#FBF7EF") => (
  <>
    <circle cx="50" cy="52" r="44" fill="#000" opacity=".07" />
    <circle cx="50" cy="50" r="44" fill={rim} />
    <circle cx="50" cy="50" r="36" fill={base} />
    <circle cx="50" cy="50" r="36" fill="none" stroke="#E2D6C2" strokeWidth=".8" />
  </>
);
const rice = (x: number, y: number, r = 15) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#FFFDF8" />
    <circle cx={x} cy={y} r={r} fill="none" stroke="#EDE4D4" strokeWidth="1" />
    {[[-5, -4], [3, -6], [6, 2], [-2, 5], [-7, 2], [1, 0]].map(([a, b], i) => (
      <ellipse key={i} cx={x + a * (r / 15)} cy={y + b * (r / 15)} rx="1.8" ry=".9" fill="#EFE8DA" transform={`rotate(${i * 37} ${x + a} ${y + b})`} />
    ))}
  </g>
);
const sambal = (x: number, y: number) => (<><circle cx={x} cy={y} r="5" fill="#C0392B" /><circle cx={x - 1.5} cy={y - 1.5} r="1.6" fill="#E35D4A" /></>);
const leaf = (x: number, y: number, rot = 0, c = "#3E7D3A") => <path d={`M${x} ${y}c4-6 12-6 14 0c-4 5-10 5-14 0z`} fill={c} transform={`rotate(${rot} ${x} ${y})`} />;

function Art({ k }: { k: ArtKey }) {
  switch (k) {
    case "rice-plate":
      return (<>{plate()}{rice(38, 46)}
        {[[60, 40], [66, 52], [56, 58], [63, 32]].map(([x, y], i) => <rect key={i} x={x - 6} y={y - 5} width="12" height="10" rx="3.5" fill={i % 2 ? "#5A2E1A" : "#6B3720"} transform={`rotate(${i * 25} ${x} ${y})`} />)}
        <path d="M52 66c6 4 14 3 18-2" stroke="#8B5A2B" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".55" />
        {leaf(30, 66, -20)}{sambal(46, 70)}</>);
    case "rice-bowl":
      return (<><circle cx="50" cy="52" r="40" fill="#000" opacity=".07" /><circle cx="50" cy="50" r="40" fill="#E7EEF1" /><circle cx="50" cy="50" r="33" fill="#CFDCE2" />{rice(50, 50, 27)}</>);
    case "fried-rice":
      return (<>{plate()}
        <ellipse cx="48" cy="52" rx="26" ry="22" fill="#B9773A" />
        {Array.from({ length: 26 }).map((_, i) => <ellipse key={i} cx={30 + ((i * 13) % 36)} cy={36 + ((i * 7) % 30)} rx="1.8" ry="1" fill={i % 3 ? "#9C5F2A" : "#D1924F"} />)}
        <circle cx="54" cy="44" r="11" fill="#FFFDF7" /><circle cx="55" cy="45" r="5" fill="#F2B233" />
        {[[34, 60], [40, 64], [28, 54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="#3E7D3A" />)}
        <path d="M70 66c3-3 8-2 9 1-1 4-7 5-9-1z" fill="#F0E0C0" /><path d="M66 72c3-3 8-2 9 1-1 4-7 5-9-1z" fill="#EBD5AE" /></>);
    case "noodle":
      return (<>{plate()}
        {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M${26 + i * 2} ${38 + (i % 3) * 4}c8 ${-6 + i} 18 ${10 - i} 30 ${2 + (i % 4)}s14 6 16 ${-2 + i % 3}`} stroke={i % 2 ? "#B4722F" : "#C98A43"} strokeWidth="3.2" fill="none" strokeLinecap="round" />)}
        <ellipse cx="44" cy="58" rx="7" ry="5" fill="#F6DC6B" /><ellipse cx="58" cy="60" rx="6" ry="4" fill="#F3D35B" />
        {[[36, 44], [62, 46], [52, 38]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" fill="#3E7D3A" />)}{sambal(70, 64)}</>);
    case "soup":
      return (<><circle cx="50" cy="52" r="42" fill="#000" opacity=".07" /><circle cx="50" cy="50" r="42" fill="#3D5A73" /><circle cx="50" cy="50" r="35" fill="#F3D27A" opacity=".9" /><circle cx="50" cy="50" r="35" fill="#E9B94A" opacity=".5" />
        {[[38, 42], [58, 40], [46, 56], [62, 58]].map(([x, y], i) => <path key={i} d={`M${x} ${y}l9 2-2 4-9-2z`} fill="#F7EFE2" />)}
        <circle cx="40" cy="58" r="7" fill="#FFFDF7" /><circle cx="40" cy="58" r="3.4" fill="#F2B233" />
        {Array.from({ length: 10 }).map((_, i) => <circle key={i} cx={30 + ((i * 17) % 40)} cy={34 + ((i * 11) % 32)} r="1.2" fill="#3E7D3A" />)}
        <path d="M60 30c4 0 8 3 8 7" stroke="#C47F27" strokeWidth="2" fill="none" /></>);
    case "satay":
      return (<>{plate()}
        {[0, 1, 2, 3].map((i) => (<g key={i} transform={`rotate(-18 50 50) translate(0 ${i * 9 - 13})`}>
          <rect x="16" y="49" width="66" height="1.6" fill="#C9A36A" />
          {[24, 34, 44, 54].map((x) => <rect key={x} x={x} y="45" width="9" height="9" rx="3" fill={(x + i) % 3 ? "#8A4A21" : "#9E5A2A"} />)}
        </g>))}
        <path d="M58 64c6-2 14 0 16 6-6 6-16 4-16-6z" fill="#A9682F" /><path d="M60 66c4-1 9 0 11 4" stroke="#C88A45" strokeWidth="1.5" fill="none" /></>);
    case "fried-chicken":
      return (<>{plate()}{rice(36, 40, 13)}
        <path d="M48 46c6-8 20-6 22 4 3 10-6 18-15 16-8-2-12-12-7-20z" fill="#C8802D" />
        <path d="M50 50c4-4 12-3 14 3" stroke="#E2A54E" strokeWidth="2.4" fill="none" />
        {Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={42 + ((i * 9) % 30)} cy={62 + ((i * 5) % 12)} r={1.4 + (i % 2)} fill="#E1A447" />)}
        {leaf(26, 60, 10)}{leaf(30, 66, -30, "#5A9A3C")}{sambal(70, 36)}</>);
    case "grill":
      return (<>{plate()}{rice(36, 40, 13)}
        <path d="M46 46c7-8 22-5 24 5 2 11-8 17-16 15-9-2-13-12-8-20z" fill="#6E3416" />
        {[0, 1, 2].map((i) => <path key={i} d={`M${50 + i * 5} 46l-6 16`} stroke="#3A1A0B" strokeWidth="1.6" opacity=".6" />)}
        <path d="M50 49c4-3 10-3 13 1" stroke="#A35A2A" strokeWidth="2" fill="none" />{leaf(26, 62, 10)}{sambal(68, 70)}</>);
    case "fish":
      return (<><ellipse cx="50" cy="53" rx="46" ry="34" fill="#000" opacity=".07" /><ellipse cx="50" cy="50" rx="46" ry="34" fill="#EFE6D6" /><ellipse cx="50" cy="50" rx="39" ry="27" fill="#FBF7EF" />
        <path d="M22 50c10-14 36-16 50 0-14 16-40 14-50 0z" fill="#7A4217" />
        <path d="M72 50l12-9v18z" fill="#6A3712" />
        {[34, 42, 50, 58].map((x) => <path key={x} d={`M${x} 40c3 6 3 14 0 20`} stroke="#4A240C" strokeWidth="1.6" fill="none" opacity=".7" />)}
        <circle cx="27" cy="47" r="1.8" fill="#FFF" /><path d="M30 64c6 4 14 5 20 2" stroke="#A35A2A" strokeWidth="2" fill="none" />
        {leaf(18, 64, 20)}{sambal(76, 70)}</>);
    case "veggie":
      return (<>{plate()}
        {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${30 + (i * 11) % 40} ${34 + (i * 7) % 30}c6-5 14-4 18 1-5 4-12 5-18-1z`} fill={i % 3 ? "#2F6E2D" : "#4C8E3A"} transform={`rotate(${i * 41} ${38 + (i * 11) % 40} ${38 + (i * 7) % 30})`} />)}
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={34 + (i * 9) % 30} y={40 + (i * 13) % 22} width="2" height="7" rx="1" fill="#9BC46A" transform={`rotate(${i * 30} ${34 + (i * 9) % 30} ${40 + (i * 13) % 22})`} />)}
        {[[44, 50], [56, 44], [52, 60]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.8" fill="#E04B35" />)}</>);
    case "fritter":
      return (<>{plate()}
        {[[36, 40, 0], [58, 38, 20], [42, 60, -15], [62, 58, 10]].map(([x, y, r], i) => (
          <g key={i} transform={`rotate(${r} ${x} ${y})`}>
            <rect x={x - 10} y={y - 7} width="20" height="14" rx={i % 2 ? 7 : 4} fill={i % 2 ? "#D49A47" : "#C58A3A"} />
            <rect x={x - 10} y={y - 7} width="20" height="14" rx={i % 2 ? 7 : 4} fill="none" stroke="#A86F2A" strokeWidth="1" />
            {[[-4, -2], [3, 2], [5, -3]].map(([a, b], j) => <circle key={j} cx={x + a} cy={y + b} r="1.2" fill="#E8B964" />)}
          </g>))}
        <circle cx="50" cy="50" r="2.2" fill="#2F6E2D" /><circle cx="53" cy="48" r="1.6" fill="#C0392B" /></>);
    case "omelette":
      return (<>{plate()}
        <path d="M26 50c0-14 14-22 26-20 14 2 24 10 22 24-2 12-16 18-28 16-12-2-20-8-20-20z" fill="#F3C64B" />
        <path d="M26 50c0-14 14-22 26-20 14 2 24 10 22 24-2 12-16 18-28 16-12-2-20-8-20-20z" fill="none" stroke="#D59B2B" strokeWidth="1.5" />
        {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={34 + (i * 13) % 34} cy={38 + (i * 7) % 26} r={1.2 + (i % 3) * .5} fill={i % 3 ? "#D99A2A" : "#3E7D3A"} />)}
        {sambal(70, 68)}</>);
    case "tea":
    case "coffee":
    case "juice": {
      const col = k === "tea" ? "#B5612A" : k === "coffee" ? "#3B2416" : "#E8A02E";
      return (<><circle cx="50" cy="52" r="36" fill="#000" opacity=".07" />
        {k === "coffee" ? <circle cx="50" cy="50" r="40" fill="#EFE6D6" /> : null}
        <circle cx="50" cy="50" r="30" fill="#E8EEF0" /><circle cx="50" cy="50" r="26" fill={col} />
        {k !== "coffee" && [[42, 44], [56, 46], [48, 58], [60, 56]].map(([x, y], i) => <rect key={i} x={x - 5} y={y - 5} width="10" height="10" rx="2" fill="#FFF" opacity=".55" transform={`rotate(${i * 20} ${x} ${y})`} />)}
        {k === "coffee" && <circle cx="44" cy="44" r="7" fill="#5A3A24" opacity=".7" />}
        {k === "juice" && <><circle cx="70" cy="30" r="9" fill="#F5B53A" /><circle cx="70" cy="30" r="6" fill="#F9D27A" /></>}
        {k === "tea" && <path d="M70 26l-14 22" stroke="#F0F0F0" strokeWidth="2.4" strokeLinecap="round" />}
        <circle cx="50" cy="50" r="30" fill="none" stroke="#D6DFE3" strokeWidth="1.5" /></>);
    }
    case "dessert":
      return (<><circle cx="50" cy="52" r="40" fill="#000" opacity=".07" /><circle cx="50" cy="50" r="40" fill="#F1E3CF" /><circle cx="50" cy="50" r="33" fill="#F7EEDC" />
        <circle cx="50" cy="50" r="28" fill="#F2E2C2" />
        {[[40, 44], [58, 42], [46, 58], [60, 58]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="9" ry="6" fill="#E9C25C" transform={`rotate(${i * 40} ${x} ${y})`} />)}
        {[[38, 54], [54, 50], [62, 48]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.4" fill="#8A4F1E" opacity=".75" />)}
        <path d="M30 40c6-3 10 0 12 3" stroke="#B07432" strokeWidth="2" fill="none" /></>);
  }
}

/** Gambar menu: foto unggahan bila ada, kalau tidak ilustrasi piring. */
export function FoodArt({ art, photo, size = 64, className, alt = "" }: { art: ArtKey; photo?: string; size?: number; className?: string; alt?: string }) {
  if (photo) return <img src={photo} alt={alt} width={size} height={size} className={"rounded-full object-cover " + (className || "")} style={{ width: size, height: size }} />;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <Art k={art} />
    </svg>
  );
}

export const ART_OPTIONS: { key: ArtKey; label: string }[] = [
  { key: "rice-plate", label: "Nasi + lauk" }, { key: "fried-rice", label: "Nasi goreng" }, { key: "rice-bowl", label: "Nasi putih" },
  { key: "noodle", label: "Mie" }, { key: "soup", label: "Soto / sup" }, { key: "satay", label: "Sate" },
  { key: "fried-chicken", label: "Ayam goreng" }, { key: "grill", label: "Bakaran" }, { key: "fish", label: "Ikan" },
  { key: "veggie", label: "Sayur" }, { key: "fritter", label: "Gorengan" }, { key: "omelette", label: "Telur" },
  { key: "tea", label: "Teh" }, { key: "coffee", label: "Kopi" }, { key: "juice", label: "Jus / es" }, { key: "dessert", label: "Penutup" },
];
