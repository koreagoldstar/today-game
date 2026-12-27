/**
 * 개발용 Supabase 흉내 서버: node scripts/today-adventure/dev-server.js  (포트 3457, 데이터는 메모리에만)
 * 화면은 운영과 똑같이 supabase-js 로 익명 로그인 + /rest/v1/rpc/adv_call 을 부른다.
 * POST /__test {skip:초} 시계 앞으로 · {sql, args} SQL 직접 (점검용) · {down:true} 서버 끊긴 척
 */
const http = require("http");
const { createHmac, randomUUID } = require("crypto");
const { open } = require("./local-db.js");
const SECRET = "local-dev-only";
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const sign = (p) => { const h = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(p)}`; return `${h}.${createHmac("sha256", SECRET).update(h).digest("base64url")}`; };
const read = (t) => { const [h, p, s] = String(t).split("."); if (createHmac("sha256", SECRET).update(`${h}.${p}`).digest("base64url") !== s) return null; const j = JSON.parse(Buffer.from(p, "base64url")); return j.exp * 1000 > Date.now() ? j : null; };

(async () => {
  const L = await open();
  let off = 0, down = false;
  const refresh = new Map();
  const session = (id) => {
    const now = Math.floor(Date.now() / 1000), rt = randomUUID();
    refresh.set(rt, id);
    const user = { id, aud: "authenticated", role: "authenticated", is_anonymous: true, email: "", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
    return { access_token: sign({ sub: id, role: "authenticated", aud: "authenticated", is_anonymous: true, iat: now, exp: now + 3600 }), token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: rt, user };
  };
  http.createServer(async (req, res) => {
    const send = (code, o) => { res.writeHead(code, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*, authorization, apikey, content-type, x-client-info, x-supabase-api-version", "Access-Control-Allow-Methods": "*" }); res.end(o == null ? "" : JSON.stringify(o)); };
    if (req.method === "OPTIONS") return send(204);
    let body = ""; for await (const c of req) body += c;
    try {
      const url = new URL(req.url, "http://x"), j = body ? JSON.parse(body) : {};
      if (url.pathname === "/__test") {
        if ("down" in j) down = j.down;
        if (j.skip) await L.setClock((off += j.skip));
        return send(200, j.sql ? (await L.db.query(j.sql, j.args || [])).rows : { off });
      }
      if (down) return req.socket.destroy();
      if (url.pathname === "/auth/v1/signup") return send(200, session(await L.newUser()));
      if (url.pathname === "/auth/v1/token") { const id = refresh.get(j.refresh_token); return id ? send(200, session(id)) : send(400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" }); }
      const me = read((req.headers.authorization || "").replace("Bearer ", ""));
      if (url.pathname === "/auth/v1/user") return me ? send(200, session(me.sub).user) : send(401, { msg: "no" });
      if (url.pathname === "/rest/v1/rpc/adv_call") return send(200, await L.call(me && me.sub, j.action, { v: null, ...j.payload }, j.req || null));
      send(404, {});
    } catch (e) { console.error(e.message); send(500, { message: e.message }); }
  }).listen(3457, "127.0.0.1", () => console.log("dev supabase http://127.0.0.1:3457"));
})();
