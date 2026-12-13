"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { FlashCard } from "@/components/flash-card";
import { sampleDecks } from "@/lib/sample-decks";
import { createId, loadDecks, saveDecks } from "@/lib/storage";
import type { Deck, FlashCard as FlashCardType } from "@/lib/types";

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function CardsApp() {
  const [ready, setReady] = useState(false);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [newDeckOpen, setNewDeckOpen] = useState(false);
  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckDescription, setNewDeckDescription] = useState("");

  useEffect(() => {
    const stored = loadDecks();
    const initial =
      stored.length === 0
        ? (() => {
            const samples = sampleDecks();
            saveDecks(samples);
            return samples;
          })()
        : stored;
    // Client-only storage: load after mount to avoid SSR/localStorage mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional hydration
    setDecks(initial);
    setSelectedDeckId(initial[0]?.id ?? null);
    setReady(true);
  }, []);

  const persist = useCallback((next: Deck[]) => {
    setDecks(next);
    saveDecks(next);
  }, []);

  const selectedDeck = useMemo(
    () => decks.find((d) => d.id === selectedDeckId) ?? null,
    [decks, selectedDeckId],
  );

  const updateDeck = useCallback(
    (deckId: string, updater: (deck: Deck) => Deck) => {
      persist(
        decks.map((d) => (d.id === deckId ? updater({ ...d }) : d)),
      );
    },
    [decks, persist],
  );

  const handleCreateDeck = () => {
    const name = newDeckName.trim();
    if (!name) return;
    const now = Date.now();
    const deck: Deck = {
      id: createId(),
      name,
      description: newDeckDescription.trim(),
      cards: [],
      createdAt: now,
      updatedAt: now,
    };
    const next = [deck, ...decks];
    persist(next);
    setSelectedDeckId(deck.id);
    setNewDeckName("");
    setNewDeckDescription("");
    setNewDeckOpen(false);
  };

  const handleDeleteDeck = (deckId: string) => {
    const next = decks.filter((d) => d.id !== deckId);
    persist(next);
    setSelectedDeckId(next[0]?.id ?? null);
  };

  if (!ready) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">Lade deine Stapel …</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:gap-8">
      <aside className="lg:w-72 lg:shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Stapel</h2>
            <p className="text-xs text-muted-foreground">
              {decks.length} {decks.length === 1 ? "Deck" : "Decks"}
            </p>
          </div>
          <Dialog open={newDeckOpen} onOpenChange={setNewDeckOpen}>
            <DialogTrigger>
              <Button size="sm">Neu</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Neuen Stapel anlegen</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="deck-name">Name</Label>
                  <Input
                    id="deck-name"
                    placeholder="z. B. Mathe Formeln"
                    value={newDeckName}
                    onChange={(e) => setNewDeckName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCreateDeck();
                    }}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="deck-desc">Beschreibung (optional)</Label>
                  <Textarea
                    id="deck-desc"
                    rows={2}
                    placeholder="Worüber lernst du?"
                    value={newDeckDescription}
                    onChange={(e) => setNewDeckDescription(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setNewDeckOpen(false)}
                >
                  Abbrechen
                </Button>
                <Button type="button" onClick={handleCreateDeck}>
                  Erstellen
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <ul className="mt-4 flex flex-col gap-2">
          {decks.length === 0 ? (
            <li className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              Noch keine Stapel. Lege den ersten an.
            </li>
          ) : (
            decks.map((deck) => (
              <li key={deck.id}>
                <button
                  type="button"
                  onClick={() => setSelectedDeckId(deck.id)}
                  className={`w-full rounded-xl border px-4 py-3 text-left transition-colors hover:bg-muted/60 ${
                    selectedDeckId === deck.id
                      ? "border-primary bg-muted/80"
                      : "border-border bg-card"
                  }`}
                >
                  <span className="block font-medium leading-tight">
                    {deck.name}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {deck.cards.length}{" "}
                    {deck.cards.length === 1 ? "Karte" : "Karten"}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </aside>

      <main className="min-w-0 flex-1">
        {!selectedDeck ? (
          <EmptyMain />
        ) : (
          <DeckWorkspace
            deck={selectedDeck}
            onUpdate={(updater) => updateDeck(selectedDeck.id, updater)}
            onDelete={() => handleDeleteDeck(selectedDeck.id)}
          />
        )}
      </main>
    </div>
  );
}

function EmptyMain() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Willkommen bei Cards</CardTitle>
        <CardDescription>
          Erstelle einen Stapel, füge Karten hinzu und starte eine Lerneinheit.
          Alles wird lokal in deinem Browser gespeichert.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}

function DeckWorkspace({
  deck,
  onUpdate,
  onDelete,
}: {
  deck: Deck;
  onUpdate: (updater: (deck: Deck) => Deck) => void;
  onDelete: () => void;
}) {
  const [tab, setTab] = useState<"edit" | "study">("edit");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{deck.name}</h1>
          {deck.description ? (
            <p className="mt-1 text-muted-foreground">{deck.description}</p>
          ) : null}
          <Badge variant="secondary" className="mt-2">
            {deck.cards.length} Karten
          </Badge>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            if (
              window.confirm(
                `Stapel „${deck.name}" wirklich löschen? Das kann nicht rückgängig gemacht werden.`,
              )
            ) {
              onDelete();
            }
          }}
        >
          Stapel löschen
        </Button>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as "edit" | "study")}
      >
        <TabsList>
          <TabsTrigger value="edit">Bearbeiten</TabsTrigger>
          <TabsTrigger value="study" disabled={deck.cards.length === 0}>
            Lernen
          </TabsTrigger>
        </TabsList>
        <TabsContent value="edit" className="mt-4">
          <EditCards deck={deck} onUpdate={onUpdate} />
        </TabsContent>
        <TabsContent value="study" className="mt-4">
          <StudySession
            key={`${deck.id}-${deck.cards.length}-${deck.updatedAt}`}
            deck={deck}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EditCards({
  deck,
  onUpdate,
}: {
  deck: Deck;
  onUpdate: (updater: (deck: Deck) => Deck) => void;
}) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");

  const addCard = () => {
    const f = front.trim();
    const b = back.trim();
    if (!f || !b) return;
    const card: FlashCardType = { id: createId(), front: f, back: b };
    onUpdate((d) => ({
      ...d,
      cards: [...d.cards, card],
      updatedAt: Date.now(),
    }));
    setFront("");
    setBack("");
  };

  const removeCard = (cardId: string) => {
    onUpdate((d) => ({
      ...d,
      cards: d.cards.filter((c) => c.id !== cardId),
      updatedAt: Date.now(),
    }));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Neue Karte</CardTitle>
          <CardDescription>Vorderseite und Rückseite eingeben.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="card-front">Vorne</Label>
            <Textarea
              id="card-front"
              rows={3}
              value={front}
              onChange={(e) => setFront(e.target.value)}
              placeholder="Frage oder Begriff"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="card-back">Hinten</Label>
            <Textarea
              id="card-back"
              rows={3}
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder="Antwort oder Übersetzung"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="button" onClick={addCard} disabled={!front.trim() || !back.trim()}>
              Karte hinzufügen
            </Button>
          </div>
        </CardContent>
      </Card>

      {deck.cards.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          Dieser Stapel ist noch leer. Füge oben deine erste Karte hinzu, um
          mit dem Lernen zu starten.
        </p>
      ) : (
        <ul className="space-y-2">
          {deck.cards.map((card, index) => (
            <li
              key={card.id}
              className="flex flex-col gap-2 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1 text-sm">
                <p>
                  <span className="font-medium text-muted-foreground">
                    #{index + 1} Vorne:
                  </span>{" "}
                  {card.front}
                </p>
                <p>
                  <span className="font-medium text-muted-foreground">
                    Hinten:
                  </span>{" "}
                  {card.back}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="shrink-0 text-destructive hover:text-destructive"
                onClick={() => removeCard(card.id)}
              >
                Entfernen
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StudySession({ deck }: { deck: Deck }) {
  const [order, setOrder] = useState<string[]>(() =>
    shuffle(deck.cards.map((c) => c.id)),
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);

  const currentId = order[index];
  const current = deck.cards.find((c) => c.id === currentId);
  const total = order.length;
  const done = index >= total;

  const restart = () => {
    setOrder(shuffle(deck.cards.map((c) => c.id)));
    setIndex(0);
    setFlipped(false);
    setKnown(0);
  };

  if (!current && !done) {
    return (
      <p className="text-sm text-muted-foreground">
        Keine Karten zum Lernen. Füge zuerst Karten hinzu.
      </p>
    );
  }

  if (done) {
    return (
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Runde geschafft</CardTitle>
          <CardDescription>
            Du hast {known} von {total} Karten als gewusst markiert.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={restart}>
            Noch einmal mischen
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!current) return null;

  const advance = (markKnown: boolean) => {
    if (markKnown) setKnown((k) => k + 1);
    setFlipped(false);
    setIndex((i) => i + 1);
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-sm text-muted-foreground">
        Karte {index + 1} von {total}
      </p>
      <FlashCard
        front={current.front}
        back={current.back}
        flipped={flipped}
        onFlip={() => setFlipped((f) => !f)}
      />
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => advance(false)}
        >
          Noch üben
        </Button>
        <Button type="button" onClick={() => advance(true)}>
          Gewusst
        </Button>
      </div>
    </div>
  );
}