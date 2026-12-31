import { findRgssEntry } from "@/src/engines/rgss/detect";
import { normalizeStoredPath } from "@/src/lib/paths";
import { getStoredFilesForGame } from "@/src/lib/storage";
import { isCocosGame } from "@/src/engines/cocos/detect";
import { isConstruct2Game } from "@/src/engines/construct2/detect";
import { isKirikiriGame } from "@/src/engines/kirikiri/detect";
import { isNscripterGame } from "@/src/engines/nscripter/detect";
import { isRpgMakerGame } from "@/src/engines/rpgmaker_mvmz/detect";
import { isTyranoGame } from "@/src/engines/tyrano/detect";
import type { GameEngine } from "@/src/engines/types";
import { isWolfGame } from "@/src/engines/wolf/detect";

export async function detectGameEngine(gameId: string): Promise<GameEngine> {
  const paths = (await getStoredFilesForGame(gameId)).map((record) =>
    normalizeStoredPath(record.path).toLowerCase(),
  );
  if (findRgssEntry(paths)) return "rgss";
  if (isKirikiriGame(paths)) return "kirikiri";
  if (isWolfGame(paths)) return "wolf";
  if (isNscripterGame(paths)) return "nscripter";
  if (isConstruct2Game(paths)) return "construct-2";
  if (isTyranoGame(paths)) return "tyrano";
  if (isRpgMakerGame(paths)) return "rpg-maker";
  if (isCocosGame(paths)) return "cocos";
  return "unknown";
}
