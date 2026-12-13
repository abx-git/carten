import { CardsApp } from "@/components/cards-app";

export default function Home() {
  return (
    <>
      <header className="border-b bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground"
            aria-hidden
          >
            C
          </div>
          <div>
            <p className="text-lg font-semibold leading-tight tracking-tight">
              Cards
            </p>
            <p className="text-xs text-muted-foreground">
              Karteikarten lokal im Browser
            </p>
          </div>
        </div>
      </header>
      <CardsApp />
    </>
  );
}