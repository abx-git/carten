import { createClient } from "jsr:@supabase/supabase-js@2";
import type { DeckId } from "../../../lib/cards/types.ts";
import { mapCartenError } from "../../../lib/game/errors.ts";
import { normalizeRoomId } from "../../../lib/game/room-id.ts";
import {
  beginDealing,
  dealCards,
  enterRoom,
  findPlayerBySeat,
  playToOpen,
  projectRoom,
  resetToLobby,
  revealFromStock,
  setDeck,
  type RoomSnapshot,
} from "../../../lib/game/room-engine.ts";

type CartenAction =
  | {
      action: "enter";
      roomId: string;
      playerName: string;
      deckId?: DeckId;
      seatToken?: string;
    }
  | { action: "sync"; seatToken: string; roomId: string }
  | { action: "set-deck"; seatToken: string; roomId: string; deckId: DeckId }
  | { action: "begin-dealing"; seatToken: string; roomId: string }
  | { action: "deal"; seatToken: string; roomId: string; cardsPerPlayer: number }
  | { action: "reveal"; seatToken: string; roomId: string; count: number }
  | { action: "play"; seatToken: string; roomId: string; cardId: string }
  | { action: "reset"; seatToken: string; roomId: string };

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const MAX_ROOMS = 400;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      throw new Error("BACKEND_ERROR");
    }

    const body = (await req.json()) as CartenAction;
    const admin = createClient(supabaseUrl, serviceKey);

    const respond = (
      state: ReturnType<typeof projectRoom>,
      extra: { seatToken?: string; roomId?: string } = {},
    ) =>
      new Response(
        JSON.stringify({
          ok: true,
          state,
          seatToken: extra.seatToken,
          roomId: extra.roomId,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );

    const loadRoom = async (roomId: string): Promise<RoomSnapshot | null> => {
      const { data, error } = await admin
        .from("carten_rooms")
        .select("state")
        .eq("id", roomId)
        .maybeSingle();
      if (error) throw new Error("BACKEND_ERROR");
      return data?.state ? (data.state as RoomSnapshot) : null;
    };

    const saveRoom = async (room: RoomSnapshot) => {
      const { error } = await admin.from("carten_rooms").upsert({
        id: room.id,
        state: room,
        updated_at: new Date().toISOString(),
      });
      if (error) throw new Error("BACKEND_ERROR");
    };

    const playerContext = async (seatToken: string, roomId: string) => {
      const room = await loadRoom(roomId);
      if (!room) throw new Error("ROOM_NOT_FOUND");
      const player = findPlayerBySeat(room, seatToken);
      if (!player) throw new Error("INVALID_SEAT");
      player.connected = true;
      return { room, player };
    };

    if (body.action === "enter") {
      const roomId = normalizeRoomId(body.roomId.trim());
      const existing = await loadRoom(roomId);

      if (!existing && !body.seatToken) {
        const { count } = await admin
          .from("carten_rooms")
          .select("id", { count: "exact", head: true });
        if ((count ?? 0) >= MAX_ROOMS) throw new Error("TOO_MANY_ROOMS");
      }

      const { room, player } = enterRoom(
        existing,
        roomId,
        body.playerName,
        body.deckId,
        body.seatToken,
      );

      await saveRoom(room);

      return respond(projectRoom(room, player.id), {
        seatToken: player.seatToken,
        roomId: room.id,
      });
    }

    const roomId = normalizeRoomId(body.roomId);
    const { room, player } = await playerContext(body.seatToken, roomId);

    switch (body.action) {
      case "sync":
        break;
      case "set-deck":
        setDeck(room, player.id, body.deckId);
        break;
      case "begin-dealing":
        beginDealing(room, player.id);
        break;
      case "deal":
        dealCards(room, player.id, body.cardsPerPlayer);
        break;
      case "reveal":
        revealFromStock(room, player.id, body.count);
        break;
      case "play":
        playToOpen(room, player.id, body.cardId);
        break;
      case "reset":
        resetToLobby(room, player.id);
        break;
      default:
        throw new Error("BACKEND_ERROR");
    }

    await saveRoom(room);
    return respond(projectRoom(room, player.id));
  } catch (e) {
    const message = mapCartenError(e);
    return new Response(JSON.stringify({ ok: false, error: message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});