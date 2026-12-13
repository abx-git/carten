"use client";

import type { DeckId } from "@/lib/cards/types";
import { mapCartenError } from "@/lib/game/errors";
import type { RoomPrivateState } from "@/lib/game/types";
import { getSupabase } from "@/lib/supabase/client";

type CartenOk = {
  ok: true;
  state: RoomPrivateState;
  seatToken?: string;
  roomId?: string;
};

type CartenErr = { ok: false; error: string };

async function invoke(body: Record<string, unknown>): Promise<CartenOk> {
  const supabase = getSupabase();
  const { data, error } = await supabase.functions.invoke("carten", { body });
  if (error) throw new Error("BACKEND_ERROR");
  const parsed = data as CartenOk | CartenErr | null;
  if (!parsed || parsed.ok === false) {
    const msg = (parsed as CartenErr | null)?.error;
    if (msg) throw new Error(msg);
    throw new Error(mapCartenError(new Error("BACKEND_ERROR")));
  }
  if (!parsed.state) throw new Error("BACKEND_ERROR");
  return parsed;
}

export async function cartenEnter(params: {
  roomId: string;
  playerName: string;
  deckId?: DeckId;
  seatToken?: string;
}) {
  return invoke({ action: "enter", ...params });
}

export async function cartenSync(seatToken: string, roomId: string) {
  return invoke({ action: "sync", seatToken, roomId });
}

export async function cartenSetDeck(
  seatToken: string,
  roomId: string,
  deckId: DeckId,
) {
  const res = await invoke({ action: "set-deck", seatToken, roomId, deckId });
  return res.state;
}

export async function cartenBeginDealing(seatToken: string, roomId: string) {
  const res = await invoke({ action: "begin-dealing", seatToken, roomId });
  return res.state;
}

export async function cartenDeal(
  seatToken: string,
  roomId: string,
  cardsPerPlayer: number,
) {
  const res = await invoke({
    action: "deal",
    seatToken,
    roomId,
    cardsPerPlayer,
  });
  return res.state;
}

export async function cartenReveal(
  seatToken: string,
  roomId: string,
  count: number,
) {
  const res = await invoke({ action: "reveal", seatToken, roomId, count });
  return res.state;
}

export async function cartenPlay(
  seatToken: string,
  roomId: string,
  cardId: string,
) {
  const res = await invoke({ action: "play", seatToken, roomId, cardId });
  return res.state;
}

export async function cartenReset(seatToken: string, roomId: string) {
  const res = await invoke({ action: "reset", seatToken, roomId });
  return res.state;
}

export function subscribeCartenRoom(
  roomId: string,
  seatToken: string,
  onState: (state: RoomPrivateState) => void,
  onError: (message: string) => void,
) {
  const supabase = getSupabase();
  const code = roomId.toUpperCase();

  const refresh = async () => {
    try {
      const res = await cartenSync(seatToken, code);
      onState(res.state);
    } catch (e) {
      const msg = e instanceof Error ? e.message : mapCartenError(e);
      onError(msg.includes("_") ? mapCartenError(e) : msg);
    }
  };

  const channel = supabase
    .channel(`carten-room-${code}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "carten_rooms",
        filter: `id=eq.${code}`,
      },
      () => void refresh(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}