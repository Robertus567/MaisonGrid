import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Chibi, lookFor, type Outfit } from "../world/chibi";

/** Halaman uji (hanya mode pengembangan): semua karakter berjejer untuk dicek. */
export default function ChibiLab() {
  const kinds: [Outfit, number][] = [["girl", 1], ["chef", 1], ["chef", 2], ["waiter", 4], ["cashier", 5], ["owner", 2], ["dress", 3], ["suit", 6]];
  return (
    <div style={{ position: "fixed", inset: 0, background: "#f3e6d6" }}>
      <Canvas camera={{ position: [0, 1.1, 4.6], fov: 40 }}>
        <hemisphereLight args={["#fff", "#886", 1.4]} />
        <directionalLight position={[2, 4, 3]} intensity={1.5} />
        {kinds.map(([k, s], i) => <Chibi key={i} look={lookFor(k, s)} p={[(i - (kinds.length - 1) / 2) * 0.75, 0, 0]} auto="none" />)}
        <OrbitControls target={[0, 0.85, 0]} />
      </Canvas>
    </div>
  );
}
