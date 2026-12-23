import { createClient } from '@supabase/supabase-js';

// Estes dois valores são públicos (já seguem no código do browser).
// O endereço e o segredo do n8n NÃO são públicos: ficam só nas variáveis do Netlify
// N8N_PLAN_URL (endereço completo do webhook, https) e N8N_PLAN_SECRET.
// Nunca usar o prefixo VITE_, que as colocaria no código do browser.
// Depois de as alterar é preciso um novo deploy.
const SUPABASE_URL = 'https://dypmdhiwpfqafehkimps.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5cG1kaGl3cGZxYWZlaGtpbXBzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY0MDAzOTAsImV4cCI6MjA3MTk3NjM5MH0.H7rVOmVHsuageLYbnqazsPuTAML9orR6gEW8fcFnK7E';

const reply = (status: number, body: object) => Response.json(body, { status });

export default async (req: Request) => {
  if (req.method !== 'POST') return reply(405, { error: 'Método não permitido' });

  const secret = process.env.N8N_PLAN_SECRET;
  const planUrl = process.env.N8N_PLAN_URL?.trim() ?? '';
  if (!secret || !planUrl.startsWith('https://')) {
    console.error('N8N_PLAN_SECRET ou N8N_PLAN_URL (https) em falta');
    return reply(500, { error: 'Configuração em falta' });
  }

  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, '');
  if (!token) return reply(401, { error: 'Sessão em falta' });

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return reply(400, { error: 'Pedido inválido' });
  }
  if (!payload || typeof payload.avaliacao_id !== 'string') {
    return reply(400, { error: 'Avaliação em falta' });
  }

  // As consultas correm com a sessão do utilizador, por isso respeitam as regras de acesso.
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) return reply(401, { error: 'Sessão inválida' });

  const { data: evaluation } = await supabase
    .from('evaluations').select('user_id').eq('id', payload.avaliacao_id).maybeSingle();
  if (!evaluation) return reply(404, { error: 'Avaliação não encontrada' });

  if (evaluation.user_id !== user.id) {
    const { data: profile } = await supabase
      .from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (profile?.role !== 'admin') return reply(403, { error: 'Sem permissão' });
  }

  try {
    const res = await fetch(planUrl, {
      method: 'POST',
      redirect: 'error', // não reenviar o segredo para outro endereço
      headers: { 'Content-Type': 'application/json', 'X-Equisecure-Secret': secret },
      body: JSON.stringify({
        avaliacao_id: payload.avaliacao_id,
        model: payload.model === 'pro' ? 'pro' : 'flash',
        exploracao: payload.exploracao,
        avaliacao_scores: payload.avaliacao_scores,
        respostas_detalhadas: payload.respostas_detalhadas,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error('n8n respondeu', res.status);
      return reply(502, { error: 'O serviço de planos não respondeu' });
    }
  } catch (error) {
    console.error('Falha ao contactar o n8n', error);
    return reply(502, { error: 'O serviço de planos não respondeu' });
  }

  // O n8n grava o plano no Supabase quando terminar; a app já espera por ele.
  return reply(202, { ok: true });
};
