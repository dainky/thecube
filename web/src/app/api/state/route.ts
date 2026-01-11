import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";

const REDIS_KEY = "thecube:state";

type HotState = {
  currentLayer: number;
};

export async function GET() {
  // Ensure singleton exists in Postgres (durable)
  const dbState =
    (await prisma.gameState.findUnique({ where: { id: 1 } })) ??
    (await prisma.gameState.create({ data: { id: 1, currentLayer: 0 } }));

  // Ensure hot state exists in Redis (fast)
  const raw = await redis.get(REDIS_KEY);
  if (!raw) {
    const init: HotState = { currentLayer: dbState.currentLayer };
    await redis.set(REDIS_KEY, JSON.stringify(init));
    return Response.json({ ok: true, currentLayer: init.currentLayer });
  }

  const state = JSON.parse(raw) as HotState;
  return Response.json({ ok: true, currentLayer: state.currentLayer });
}
