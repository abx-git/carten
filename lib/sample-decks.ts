import type { Deck } from "./types";
import { createId } from "./storage";

export function sampleDecks(): Deck[] {
  const now = Date.now();
  return [
    {
      id: createId(),
      name: "Deutsch → Englisch",
      description: "Alltagsvokabeln zum Start",
      createdAt: now,
      updatedAt: now,
      cards: [
        { id: createId(), front: "Hallo", back: "Hello" },
        { id: createId(), front: "Danke", back: "Thank you" },
        { id: createId(), front: "Auf Wiedersehen", back: "Goodbye" },
        { id: createId(), front: "Wie geht es dir?", back: "How are you?" },
      ],
    },
  ];
}