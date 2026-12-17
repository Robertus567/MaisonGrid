import { memo, useMemo } from "react";
import type { Ingredient, IngredientCategory } from "../domain/types";
import { ingredientState } from "../domain/logic";
import { B, Ball, C, Cyl, G, mat } from "./parts";
import { MARKET } from "./City";
import { useCanvasTex, SANS } from "./tex";

const AISLES: { cat: IngredientCategory; color: string }[] = [
  { cat: "Protein", color: "#b0392a" }, { cat: "Sayur & buah", color: "#3d6b54" }, { cat: "Bumbu & rempah", color: "#a8792e" },
  { cat: "Bahan pokok", color: "#7a5a3c" }, { cat: "Minuman", color: "#2d5b86" }, { cat: "Kemasan", color: "#6f7679" },
];
const PRODUCT_TONE: Record<IngredientCategory, string[]> = {
  Protein: ["#d98c7c", "#e8d3b0", "#f0e6cf"], "Sayur & buah": ["#5f9a4a", "#d24a2f", "#e2b33c", "#8bbf5a"], "Bumbu & rempah": ["#c46a3a", "#8f2f26", "#e0c493"],
  "Bahan pokok": ["#f2efe5", "#e4c58a", "#d9b070"], Minuman: ["#3b2a20", "#5e8a3c", "#f4f2ec"], Kemasan: ["#e8e1d4", "#b5a789"],
};

/** Bagian dalam Grand Pangan Market: lorong per kategori, produk = bahan di persediaan rumah makan. */
export const MarketInside = memo(function MarketInside({ ingredients, cart, onPick }: { ingredients: Ingredient[]; cart: Record<string, number>; onPick: (i: Ingredient) => void }) {
  const byCat = useMemo(() => AISLES.map((a) => ({ ...a, items: ingredients.filter((i) => i.category === a.cat) })).filter((a) => a.items.length), [ingredients]);
  return (
    <group position={[MARKET.x, 0, MARKET.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow material={mat("#ece8df", { rough: 0.35 })}><planeGeometry args={[56, 36]} /></mesh>
      <B p={[0, 0, -18]} s={[56, 11, 0.3]} c="#f4efe6" />
      <B p={[-28, 0, 0]} s={[0.3, 11, 36]} c="#f4efe6" />
      <B p={[28, 0, 0]} s={[0.3, 11, 36]} c="#f4efe6" />
      <B p={[0, 9.5, -17.7]} s={[56, 0.8, 0.2]} c="#b0392a" />
      {/* lampu panjang di plafon */}
      {[-16, -8, 8, 16].map((x) => <B key={x} p={[x, 10, -2]} s={[0.4, 0.1, 26]} c="#ffffff" o={{ emissive: "#fff5dc" }} cast={false} />)}
      {byCat.map((a, k) => {
        const x = -20 + k * (40 / Math.max(1, byCat.length - 1));
        return <Aisle key={a.cat} x={x} color={a.color} cat={a.cat} items={a.items} cart={cart} onPick={onPick} />;
      })}
      {/* kasir supermarket */}
      {[-14, -6, 2].map((x) => <group key={x}><B p={[x, 0, 12]} s={[1, 0.9, 3]} c="#3a3f42" /><B p={[x, 0.9, 11.2]} s={[0.4, 0.35, 0.3]} c={C.ink} /></group>)}
      <Cart p={[8, 0, 12]} />
      <Cart p={[10, 0, 13]} />
    </group>
  );
});

function Aisle({ x, color, cat, items, cart, onPick }: { x: number; color: string; cat: IngredientCategory; items: Ingredient[]; cart: Record<string, number>; onPick: (i: Ingredient) => void }) {
  const sign = useCanvasTex(512, 128, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#fff"; g.font = `700 54px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(cat, 256, 66);
  }, [cat, color]);
  const tones = PRODUCT_TONE[cat];
  return (
    <group position={[x, 0, -2]}>
      <B p={[0, 0, 0]} s={[1.4, 2.4, 18]} c="#e3ddd1" />
      {[0.5, 1.2, 1.9].map((y) => <group key={y}><B p={[-0.75, y, 0]} s={[0.4, 0.05, 18]} c="#c9c2b4" cast={false} /><B p={[0.75, y, 0]} s={[0.4, 0.05, 18]} c="#c9c2b4" cast={false} /></group>)}
      <mesh position={[0, 4.4, 0]} rotation={[0, 0, 0]}><planeGeometry args={[4, 1]} /><meshBasicMaterial map={sign} toneMapped={false} side={2} /></mesh>
      <B p={[0, 2.4, 0]} s={[0.06, 1.5, 0.06]} c={C.ink} cast={false} />
      {items.map((it, i) => {
        const z = -7.5 + (i * 15) / Math.max(1, items.length - 1 || 1);
        const s = ingredientState(it);
        const tone = tones[i % tones.length];
        return (
          <G key={it.id} p={[0, 0, items.length === 1 ? 0 : z]} onClick={(e) => { e.stopPropagation(); onPick(it); }} onOver={() => {}} onOut={() => {}}>
            {[-0.75, 0.75].map((side) => [0.55, 1.25, 1.95].map((y) => (
              <group key={side + "" + y} position={[side, y, 0]}>
                {cat === "Sayur & buah" || cat === "Protein" ? [-0.35, 0, 0.35].map((dz) => <Ball key={dz} p={[0, 0.14, dz]} r={0.14} c={tone} />)
                  : cat === "Minuman" || cat === "Bumbu & rempah" ? [-0.35, 0, 0.35].map((dz) => <Cyl key={dz} p={[0, 0, dz]} r={0.09} h={0.34} c={tone} />)
                  : [-0.3, 0.05].map((dz) => <B key={dz} p={[0, 0, dz]} s={[0.3, 0.42, 0.32]} c={tone} />)}
              </group>
            )))}
          </G>
        );
      })}
    </group>
  );
}

function Cart({ p }: { p: [number, number, number] }) {
  return (
    <G p={p}>
      <B p={[0, 0.45, 0]} s={[0.6, 0.5, 0.9]} c="#b0392a" o={{ metal: 0.3 }} />
      {[[-0.25, -0.35], [0.25, -0.35], [-0.25, 0.35], [0.25, 0.35]].map(([x, z], i) => <Ball key={i} p={[x, 0.08, z]} r={0.08} c={C.ink} />)}
      <B p={[0, 0.95, 0.45]} s={[0.6, 0.05, 0.05]} c={C.ink} />
    </G>
  );
}
