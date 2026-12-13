import { Lobby } from "@/components/lobby";

export default function Home() {
  return (
    <>
      <header className="border-b border-emerald-500/20 bg-black/30 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:px-6">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-xl shadow-lg"
            aria-hidden
          >
            🃏
          </div>
          <div>
            <p className="font-heading text-xl font-bold tracking-tight text-emerald-50">
              g2
            </p>
            <p className="text-xs text-emerald-100/60">
              Online-Kartentisch · Crazy Eights
            </p>
          </div>
        </div>
      </header>
      <Lobby />
    </>
  );
}