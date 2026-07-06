/**
 * Banque SG — Cloudflare Worker v5
 * Email (Resend) + SMS (ClickSend)
 */

const RESEND_API_KEY = 're_DvpU9VpF_Gf6HKQP97NQiyhcS2HeptFcm';
const RESEND_FROM    = 'Banque SG <noreply@sagradocorpo.com.br>';

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS }
  });
}

export default {
  async fetch(request, env) {

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);

    // ── GET / → health check ─────────────────────────────────
    if (url.pathname === '/') {
      return json({
        status:  'ok',
        service: 'Banque SG Worker',
        version: '5.0.0',
        routes:  ['/send-email', '/send-sms']
      });
    }

    // ── POST /send-email ─────────────────────────────────────
    if (request.method === 'POST' && url.pathname === '/send-email') {
      let body;
      try { body = await request.json(); }
      catch (e) { return json({ error: 'JSON invalide : ' + e.message }, 400); }

      const missing = ['to', 'subject', 'html'].filter(k => !body[k]);
      if (missing.length) return json({ error: 'Champs manquants : ' + missing.join(', ') }, 400);

      const payload = {
        from:    RESEND_FROM,
        to:      Array.isArray(body.to) ? body.to : [body.to],
        subject: body.subject,
        html:    body.html,
      };
      if (body.attachments?.length) payload.attachments = body.attachments;

      let resendResp;
      try {
        resendResp = await fetch('https://api.resend.com/emails', {
          method:  'POST',
          headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body:    JSON.stringify(payload),
        });
      } catch (e) {
        return json({ error: 'Impossible de joindre api.resend.com : ' + e.message }, 502);
      }

      const resendData = await resendResp.json();
      if (resendResp.ok) return json({ success: true, id: resendData.id, to: payload.to });

      return json({
        error: resendData.message || 'Erreur Resend',
        code:  resendResp.status,
        hint:  resendResp.status === 403 ? '⚠️ Domaine non vérifié sur Resend'
             : resendResp.status === 401 ? '⚠️ Clé API invalide' : null
      }, 502);
    }

    // ── POST /send-sms (ClickSend) ───────────────────────────
    if (request.method === 'POST' && url.pathname === '/send-sms') {
      let body;
      try { body = await request.json(); }
      catch (e) { return json({ error: 'JSON invalide : ' + e.message }, 400); }

      if (!body.to || !body.message) {
        return json({ error: 'Champs manquants : to, message requis' }, 400);
      }

      const username    = 'achinata94@gmail.com';
      const apiKey      = '6904A713-4FC8-ED44-14C2-C3A95AEB182C';
      const credentials = btoa(username + ':' + apiKey);
      const phone       = body.to.replace(/\s+/g, '');

      console.log('📱 SMS ClickSend à:', phone);

      let csResp;
      try {
        csResp = await fetch('https://rest.clicksend.com/v3/sms/send', {
          method: 'POST',
          headers: {
            'Authorization': 'Basic ' + credentials,
            'Content-Type':  'application/json',
          },
          body: JSON.stringify({
            messages: [{
              to:     phone,
              body:   body.message,
              source: 'BanqueSG',
            }]
          }),
        });
      } catch (e) {
        return json({ error: 'Impossible de joindre ClickSend : ' + e.message }, 502);
      }

      const csData = await csResp.json();
      console.log('📩 ClickSend réponse:', JSON.stringify(csData));

      const msg = csData?.data?.messages?.[0];
      if (csResp.ok && msg && msg.status === 'SUCCESS') {
        return json({ success: true, id: msg.message_id, to: phone });
      }

      return json({
        error: msg?.status || csData?.response_msg || 'Erreur ClickSend inconnue',
        detail: csData
      }, 502);
    }

    return json({ error: 'Route introuvable : ' + url.pathname }, 404);
  }
};