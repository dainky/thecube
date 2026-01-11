import { redis } from "@/lib/redis";
import { GRID, CELLS, redisLayerKey } from "@/lib/game";
import { prisma } from "@/lib/prisma";

type HitBody = {
  x: number;
  y: number;
};

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as HitBody | null;
  if (!body) return Response.json({ ok: false }, { status: 400 });

  const { x, y } = body;
  if (x < 0 || y < 0 || x >= GRID || y >= GRID) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const index = y * GRID + x;
  if (index >= CELLS) {
    return Response.json({ ok: false }, { status: 400 });
  }

  // get current layer
  const dbState =
    (await prisma.gameState.findUnique({ where: { id: 1 } })) ??
    (await prisma.gameState.create({
      data: { id: 1, currentLayer: 0 },
    }));

  const key = redisLayerKey(dbState.currentLayer);

  // bit math
  const byteIndex = Math.floor(index / 8);
  const bitIndex = index % 8;
  const mask = 1 << bitIndex;

  const buf = (await redis.getBuffer(key)) ?? Buffer.alloc(Math.ceil(CELLS / 8));

  // already broken?
  if (buf[byteIndex] & mask) {
    return Response.json({ ok: true, broken: false });
  }

  // break it
  buf[byteIndex] |= mask;
  await redis.set(key, buf);

  return Response.json({ ok: true, broken: true });
}

