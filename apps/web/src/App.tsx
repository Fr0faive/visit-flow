import { SEGMENTS } from "@visit-flow/shared";

export default function App() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Visit Flow</h1>
      <p className="text-sm text-neutral-500">Segmen tersedia: {SEGMENTS.join(", ")}</p>
    </main>
  );
}
