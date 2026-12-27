import { buildSessionCookie, type CfEnv, jsonResponse, type PagesFunction } from '../../server/cf.js';

export const onRequestPost: PagesFunction<CfEnv> = async ({ request }) =>
  jsonResponse(
    { ok: true },
    200,
    { 'set-cookie': buildSessionCookie(request, '', 0) },
  );

// Un GET a un endpoint solo-POST no debe caer en la página (SPA): responder 405 JSON.
export const onRequestGet: PagesFunction<CfEnv> = async () =>
  jsonResponse({ ok: false, reason: 'method_not_allowed' }, 405, { allow: 'POST' });
