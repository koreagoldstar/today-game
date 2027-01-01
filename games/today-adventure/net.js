/** 서버 연결: Supabase 익명 로그인 + adv_call 하나. 보상은 서버 답이 와야 확정된다. */
(() => {
  "use strict";
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]live=1/.test(location.search);
  // 아래 두 값은 공개해도 되는 값이다 (비밀 열쇠는 여기 절대 넣지 않는다)
  const CONFIG = LOCAL
    ? { url: "http://127.0.0.1:3457", key: "local", turnstile: "" }
    : { url: "https://zusdntglduuqbfaafbjs.supabase.co", key: "sb_publishable_FRxjqkldclftDP3eVzgmzA_afQuA4Vd", turnstile: "" };

  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16)));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let sb = null;
  let chain = Promise.resolve();
  let online = true;
  const watchers = [];
  const setOnline = (v) => { if (online !== v) { online = v; watchers.forEach((f) => f(v)); } };

  /** 로봇 막기 (Cloudflare Turnstile): 새 계정을 만들 때만 */
  function captcha() {
    if (!CONFIG.turnstile) return Promise.resolve(undefined);
    return new Promise((ok, no) => {
      const box = document.getElementById("captcha");
      const go = () => window.turnstile.render(box, { sitekey: CONFIG.turnstile, language: "ko", callback: (t) => { box.replaceChildren(); ok(t); }, "error-callback": () => no(new Error("captcha")) });
      if (window.turnstile) return go();
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.onload = go;
      s.onerror = () => no(new Error("captcha"));
      document.head.appendChild(s);
    });
  }

  async function login() {
    if (!CONFIG.url) throw new Error("no_server");
    sb = sb || window.supabase.createClient(CONFIG.url, CONFIG.key, { auth: { storageKey: "today-adventure-auth", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;
    if (data.session) return data.session;
    const captchaToken = await captcha();
    const made = await sb.auth.signInAnonymously({ options: { captchaToken } });
    if (made.error) throw made.error.code === "anonymous_provider_disabled" ? new Error("no_server") : made.error;
    return made.data.session;
  }

  async function send(action, body, req) {
    const payload = { ...body, v: window.ADV_BALANCE.version };
    // 같은 요청 번호로 다시 보내니, 답만 못 받은 경우에도 두 번 지급되지 않는다
    for (let i = 0; ; i++) {
      const { data, error, status } = await sb.rpc("adv_call", { action, req, payload });
      if (!error) { if (action !== "town") setOnline(true); return data; } // 이웃 자리 소식은 연결 복구로 치지 않는다: 밀린 보상이 확정돼야 복구
      if (status >= 400 && status < 500) return { ok: false, error: status === 401 || status === 403 ? "auth" : "bad_request" };
      setOnline(false);
      if (i >= 2) return { ok: false, error: "net" };
      await wait(800 * (i + 1));
    }
  }
  /** 바꾸는 요청은 차례대로 하나씩 */
  function call(action, payload = {}) {
    const req = uuid();
    const p = chain.then(() => send(action, payload, req));
    chain = p.catch(() => {});
    return p;
  }
  const ask = (action, payload = {}) => send(action, payload, null);
  window.ADV_NET = { login, call, ask, onStatus: (f) => watchers.push(f), get online() { return online; } };
})();
