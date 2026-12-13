import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function clean(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405)

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ error: 'El envío no tiene un formato válido.' }, 400)
  }

  // El campo trampa descarta bots sin confirmarles si el envío fue aceptado.
  if (clean(body._gotcha, 200)) return json({ ok: true }, 201)

  const nombre = clean(body.nombre, 60)
  const apellidos = clean(body.apellidos, 80)
  const email = clean(body.email, 120).toLowerCase()
  const telefono = clean(body.telefono, 30)
  const ciudad = clean(body.ciudad, 60)
  const servicio = clean(body.servicio, 100)
  const comentarios = clean(body.comentarios, 500)

  if (nombre.length < 2 || apellidos.length < 2) return json({ error: 'Escribe tu nombre y apellidos.' }, 400)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Escribe un correo válido.' }, 400)
  if (!/^[+0-9\s()\-]{7,30}$/.test(telefono)) return json({ error: 'Escribe un teléfono válido.' }, 400)
  if (!servicio) return json({ error: 'Selecciona un servicio de interés.' }, 400)
  if (body.acepta_privacidad !== true) return json({ error: 'Debes aceptar el tratamiento de datos.' }, 400)

  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !serviceKey) return json({ error: 'El servicio de registro no está configurado.' }, 500)

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { error } = await supabase.from('registros').insert({
    nombre,
    apellidos,
    email,
    telefono,
    ciudad,
    servicio,
    comentarios,
    acepta_privacidad: true,
    consentimiento_at: new Date().toISOString(),
    origen: 'web',
  })

  if (error) return json({ error: 'No se pudo guardar el registro. Inténtalo de nuevo más tarde.' }, 500)
  return json({ ok: true }, 201)
})

