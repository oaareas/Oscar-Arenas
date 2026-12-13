import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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
  if (request.method !== 'GET' && request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405)

  const url = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const adminEmails = (Deno.env.get('ADMIN_EMAILS') || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
  if (!url || !anonKey || !serviceKey || adminEmails.length === 0) {
    return json({ error: 'El panel administrativo no está configurado.' }, 500)
  }

  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return json({ error: 'Inicia sesión para continuar.' }, 401)

  const authClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data: { user }, error: authError } = await authClient.auth.getUser(token)
  if (authError || !user?.email) return json({ error: 'La sesión no es válida. Inicia sesión de nuevo.' }, 401)
  if (!adminEmails.includes(user.email.toLowerCase())) return json({ error: 'Tu cuenta no tiene acceso al panel.' }, 403)

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  if (request.method === 'GET') {
    const { data, error } = await admin
      .from('registros')
      .select('id, nombre, apellidos, email, telefono, ciudad, servicio, comentarios, created_at, origen')
      .order('created_at', { ascending: false })
      .limit(1000)
    if (error) return json({ error: 'No se pudieron consultar los registros.' }, 500)
    return json({ registros: data || [] })
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ error: 'El envío no tiene un formato válido.' }, 400)
  }

  const nombre = clean(body.nombre, 60)
  const apellidos = clean(body.apellidos, 80)
  const email = clean(body.email, 120).toLowerCase()
  const telefono = clean(body.telefono, 30)
  const ciudad = clean(body.ciudad, 60)
  const servicio = clean(body.servicio, 100)
  const comentarios = clean(body.comentarios, 500)
  if (nombre.length < 2 || apellidos.length < 2) return json({ error: 'Escribe el nombre y los apellidos.' }, 400)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Escribe un correo válido.' }, 400)
  if (!/^[+0-9\s()\-]{7,30}$/.test(telefono)) return json({ error: 'Escribe un teléfono válido.' }, 400)
  if (!servicio) return json({ error: 'Selecciona un servicio.' }, 400)
  if (body.acepta_privacidad !== true) return json({ error: 'Confirma que tienes autorización para registrar estos datos.' }, 400)

  const { data, error } = await admin.from('registros').insert({
    nombre,
    apellidos,
    email,
    telefono,
    ciudad,
    servicio,
    comentarios,
    acepta_privacidad: true,
    consentimiento_at: new Date().toISOString(),
    origen: 'panel',
  }).select('id, nombre, apellidos, email, telefono, ciudad, servicio, comentarios, created_at, origen').single()

  if (error) return json({ error: 'No se pudo guardar el registro.' }, 500)
  return json({ registro: data }, 201)
})

