import { type CfEnv, jsonResponse, type PagesFunction } from '../../../server/cf.js';
import { deleteCertById } from '../cert.js';

export const onRequestDelete: PagesFunction<CfEnv> = async ({ request, env, params }) => {
  const body = (await request.json().catch(() => null)) as { sessionToken?: string } | null;
  const rawId = typeof params.id === 'string' ? params.id : '';
  return deleteCertById(request, env, rawId, body?.sessionToken);
};

export const onRequest: PagesFunction<CfEnv> = async ({ request, env, params }) => {
  if (request.method === 'DELETE') {
    return onRequestDelete({ request, env, params });
  }
  return jsonResponse({ ok: false, reason: 'method_not_allowed' }, 405);
};
