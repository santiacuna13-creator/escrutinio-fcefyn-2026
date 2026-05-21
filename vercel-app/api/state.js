// Vercel serverless function: /api/state
// GET  → devuelve el estado actual del escrutinio (objeto JSON)
// POST → reemplaza el estado actual (body: {state, lastUpdate, updatedBy})
// Requiere Vercel KV configurado (variable de entorno KV_REST_API_URL / KV_REST_API_TOKEN
// se inyectan automaticamente cuando agregas la KV store al proyecto)

import { kv } from '@vercel/kv';

const KEY = 'escrutinio_fcefyn_2026';

export default async function handler(req, res) {
  // CORS - permitir acceso desde cualquier origen (es un dashboard publico de fiscalizacion)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const data = await kv.get(KEY);
      return res.status(200).json(data || { state: {}, lastUpdate: null, updatedBy: null });
    }

    if (req.method === 'POST') {
      const body = req.body;
      if (!body || typeof body !== 'object' || !body.state) {
        return res.status(400).json({ error: 'Body invalido. Esperaba {state, lastUpdate, updatedBy}' });
      }
      const payload = {
        state: body.state,
        lastUpdate: body.lastUpdate || new Date().toISOString(),
        updatedBy: body.updatedBy || 'anonimo',
        savedAt: new Date().toISOString()
      };
      await kv.set(KEY, payload);
      return res.status(200).json({ ok: true, savedAt: payload.savedAt });
    }

    if (req.method === 'DELETE') {
      // Solo permitir borrar si se pasa un token simple (anti-accidente)
      const token = req.headers['x-reset-token'];
      if (token !== 'CONFIRMAR_BORRADO_TOTAL') {
        return res.status(403).json({ error: 'Token de confirmacion requerido' });
      }
      await kv.del(KEY);
      return res.status(200).json({ ok: true, message: 'Estado borrado' });
    }

    return res.status(405).json({ error: 'Metodo no permitido' });
  } catch (err) {
    console.error('Error en /api/state:', err);
    return res.status(500).json({ error: err.message });
  }
}
