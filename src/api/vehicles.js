import { get, put } from "@vercel/blob";
import { requireAdmin } from "./_lib/auth.js";

const PATH = "vehicles.json";

async function readVehicles() {
  try {
    const blob = await get(PATH, { access: "private" });
    if (!blob || blob.statusCode !== 200) return [];
    const raw = await new Response(blob.stream).text();
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function saveVehicles(vehicles) {
  await put(PATH, JSON.stringify(vehicles), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60
  });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      return res.status(200).json(await readVehicles());
    }
    if (req.method === "POST") {
      if (!requireAdmin(req, res)) return;
      const vehicle = req.body || {};
      if (!vehicle.title || !vehicle.brand || !vehicle.model || !vehicle.img || !Number.isFinite(Number(vehicle.price))) {
        return res.status(400).json({ error: "Marka, model, başlık, fotoğraf ve fiyat zorunludur." });
      }
      const vehicles = await readVehicles();
      vehicles.unshift(vehicle);
      await saveVehicles(vehicles);
      return res.status(200).json({ ok: true });
    }
    if (req.method === "PUT") {
      if (!requireAdmin(req, res)) return;
      const vehicle = req.body || {};
      if (!vehicle.id || !vehicle.title || !vehicle.brand || !vehicle.model || !vehicle.img || !Number.isFinite(Number(vehicle.price))) {
        return res.status(400).json({ error: "İlan bilgileri eksik." });
      }
      const vehicles = await readVehicles();
      const index = vehicles.findIndex(item => String(item.id) === String(vehicle.id));
      if (index < 0) return res.status(404).json({ error: "Düzenlenecek ilan bulunamadı." });
      vehicles[index] = { ...vehicles[index], ...vehicle, id: vehicles[index].id };
      await saveVehicles(vehicles);
      return res.status(200).json({ ok: true });
    }
    if (req.method === "DELETE") {
      if (!requireAdmin(req, res)) return;
      const { id } = req.body || {};
      const vehicles = await readVehicles();
      const updated = vehicles.filter(item => String(item.id) !== String(id));
      if (updated.length === vehicles.length) return res.status(404).json({ error: "İlan bulunamadı." });
      await saveVehicles(updated);
      return res.status(200).json({ ok: true });
    }
    res.setHeader("Allow", "GET, POST, PUT, DELETE");
    return res.status(405).end();
  } catch (error) {
    console.error("Vehicles API error:", error);
    return res.status(500).json({ error: "Araç ilanları şu anda yüklenemiyor." });
  }
}