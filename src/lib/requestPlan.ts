import { supabase } from '../supabaseClient';

/** Pede a geração do plano. O resultado chega mais tarde, através do Supabase. */
export async function requestPlan(payload: object): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sessão expirada');

  const response = await fetch('/.netlify/functions/generate-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`Pedido de plano falhou (${response.status})`);
}
