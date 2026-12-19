import { buildSessionCookie, type CfEnv, jsonResponse, type PagesFunction } from '../../server/cf.js';

export const onRequestPost: PagesFunction<CfEnv> = async ({ request }) =>
  jsonResponse(
    { ok: true },
    200,
    { 'set-cookie': buildSessionCookie(request, '', 0) },
  );
