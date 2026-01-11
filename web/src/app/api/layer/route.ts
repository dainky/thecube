import { redis } from "@/lib/redis";
import { GRID, LAYER_BYTES, redisLayerKey } from "@/lib/game";
import { prisma } from "@/lib/prisma";

function toBase64(bytes: Uint8Array) {
  return Buffer.from(bytes).toString("base64");
}

export async function GET() {
  // durable state (which layer are we on?)
  const dbState =
    (await prisma.gameState.findUnique({ where: { id: 1 } })) ??
    (await prisma.gameState.create({
      data: { id: 1, currentLayer: 0 },
    }));

  const layer = dbState.currentLayer;
  const key = redisLayerKey(layer);

  // hot state (bitset of blocks)
  let buf = await redis.getBuffer(key);

  if (!buf) {
    buf = Buffer.alloc(LAYER_BYTES);
    await redis.set(key, buf);
  }

  return Response.json({
    ok: true,
    layer,
    grid: GRID,
    bits: toBase64(new Uint8Array(buf)),
  });
}
