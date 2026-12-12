// Vercel 함수: 홈페이지 문의 → 수파베이스 inquiries 표에 한 줄 저장
// 열쇠 값은 코드에 쓰지 않고 Vercel 환경변수에서 읽는다.
//   SUPABASE_URL       예) https://xxxx.supabase.co
//   SUPABASE_ANON_KEY  공개용 열쇠 (anon / publishable). service_role 열쇠는 절대 넣지 않는다.

const ITEMS = ['책상', '의자', '책장', '기타'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST 요청만 받습니다' });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return res.status(500).json({ error: '서버 설정이 아직 끝나지 않았습니다' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  // 숨은 칸이 채워져 있으면 스팸 로봇 → 저장하지 않고 성공처럼 응답
  if (body.website) return res.status(200).json({ ok: true });

  const clean = v => (typeof v === 'string' ? v.trim() : '');
  const row = {
    name: clean(body.name).slice(0, 50),
    contact: clean(body.contact).slice(0, 100),
    item: ITEMS.includes(clean(body.item)) ? clean(body.item) : '기타',
    message: clean(body.message).slice(0, 2000) || null,
  };
  if (!row.name || row.contact.length < 3) {
    return res.status(400).json({ error: '이름과 연락처를 적어 주세요' });
  }

  const headers = {
    'Content-Type': 'application/json',
    apikey: key,
    Prefer: 'return=minimal', // 저장만 하고 아무것도 돌려받지 않는다 (읽기 권한 불필요)
  };
  // 예전 방식 anon 열쇠(JWT)는 Authorization 머리말도 함께 보낸다
  if (!key.startsWith('sb_')) headers.Authorization = `Bearer ${key}`;

  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/inquiries`, {
      method: 'POST', headers, body: JSON.stringify(row),
    });
    if (!r.ok) {
      console.error('supabase insert failed', r.status, await r.text());
      return res.status(502).json({ error: '저장 중 문제가 생겼습니다' });
    }
    return res.status(201).json({ ok: true });
  } catch (e) {
    console.error('supabase request error', e);
    return res.status(502).json({ error: '저장 서버에 연결하지 못했습니다' });
  }
};
