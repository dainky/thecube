"use client";

import { useEffect, useRef, useState } from "react";

type LayerResponse = {
  ok: boolean;
  layer: number;
  grid: number;
  bits: string; // base64
};

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function isBroken(bytes: Uint8Array, index: number): boolean {
  const byteIndex = index >> 3; // /8
  const bitIndex = index & 7;   // %8
  return (bytes[byteIndex] & (1 << bitIndex)) !== 0;
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [layer, setLayer] = useState<number>(0);
  const [grid, setGrid] = useState<number>(128);
  const [bits, setBits] = useState<Uint8Array | null>(null);
  const [status, setStatus] = useState<string>("loading...");

  async function loadLayer() {
    try {
      const res = await fetch("/api/layer", { cache: "no-store" });
      const data = (await res.json()) as LayerResponse;
      if (!data.ok) throw new Error("api/layer not ok");

      setLayer(data.layer);
      setGrid(data.grid);
      setBits(base64ToBytes(data.bits));
      setStatus("online");
    } catch (e) {
      setStatus("error loading layer");
    }
  }

  function draw() {
    const canvas = canvasRef.current;
    if (!canvas || !bits) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // background
    ctx.clearRect(0, 0, W, H);

    const cellSize = Math.floor(Math.min(W, H) / grid);
    const offsetX = Math.floor((W - cellSize * grid) / 2);
    const offsetY = Math.floor((H - cellSize * grid) / 2);

    // draw cells
    for (let y = 0; y < grid; y++) {
      for (let x = 0; x < grid; x++) {
        const index = y * grid + x;
        const broken = isBroken(bits, index);

        // intact = light, broken = dark (no fancy colors yet)
        ctx.fillStyle = broken ? "#111" : "#ddd";
        ctx.fillRect(offsetX + x * cellSize, offsetY + y * cellSize, cellSize, cellSize);
      }
    }
  }

  async function hit(x: number, y: number) {
    try {
      await fetch("/api/hit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ x, y }),
      });
      await loadLayer();
    } catch {
      // ignore
    }
  }

  function onClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas || !bits) return;

    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    const cellSize = Math.floor(Math.min(canvas.width, canvas.height) / grid);
    const offsetX = Math.floor((canvas.width - cellSize * grid) / 2);
    const offsetY = Math.floor((canvas.height - cellSize * grid) / 2);

    const x = Math.floor((cx * (canvas.width / rect.width) - offsetX) / cellSize);
    const y = Math.floor((cy * (canvas.height / rect.height) - offsetY) / cellSize);

    if (x < 0 || y < 0 || x >= grid || y >= grid) return;

    hit(x, y);
  }

  useEffect(() => {
    loadLayer();

    // polling so multiple people see changes
    const t = setInterval(loadLayer, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bits, grid]);

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center gap-4 p-6">
      <div className="w-full max-w-4xl flex items-baseline justify-between">
        <h1 className="text-3xl font-bold">thecube</h1>
        <div className="text-sm opacity-80">
          status: {status} • layer: {layer}
        </div>
      </div>

      <div className="w-full max-w-4xl rounded-xl border border-white/10 bg-white/5 p-4">
        <canvas
          ref={canvasRef}
          width={900}
          height={900}
          onClick={onClick}
          className="w-full h-auto rounded-lg cursor-crosshair"
        />
        <div className="mt-3 text-sm opacity-70">
          Click blocks to break them. Refresh / open on another device to see shared progress.
        </div>
      </div>
    </main>
  );
}
