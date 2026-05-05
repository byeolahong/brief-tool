export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { reviews, total } = req.body;
  if (!reviews || !reviews.length) {
    return res.status(400).json({ error: '리뷰 데이터가 없습니다' });
  }

  const sample = reviews.slice(0, 30).join('\n---\n');

  const prompt = `당신은 롯데렌터카 마이카의 시니어 카피라이터입니다.
총 ${total}건의 고객 리뷰를 분석해 카테고리별 마케팅 문구를 추출하세요.

[롯데렌터카 마이카 카피라이팅 원칙]
실제 마이카 배너에서 검증된 문체를 그대로 따릅니다.

타이틀 규칙:
- 숫자+단위로 임팩트: "계약부터 출고까지 단 7일" / "1년마다 바꿔타도 부담 ZERO"
- 명사형 또는 동사원형 종결, 마침표 없음
- 15자 이내, 줄바꿈 필요 시 \\n 사용
- 금지: ~합니다/~하세요, 막연한 형용사

서브카피 규칙:
- 타이틀 혜택을 한 줄로 구체화
- 중간점(·)으로 여러 혜택 나열 가능
- 마침표 없음, 25자 이내

키워드 태그: 고객 고민/니즈 10자 이내

[고객 리뷰]
${sample}

아래 JSON만 응답 (마크다운 없이, 한국어):
{"stats":{"totalReviews":${total},"positiveKeywords":0,"mainThemes":0},"copies":[{"theme":"speed","themeLabel":"빠른 출고","quote":"실제인용구 30자이내","reviewCount":0,"positiveCount":0,"keyword":"키워드 10자이내","title":"타이틀 15자이내","sub":"서브카피 25자이내"}]}
theme: speed/service/value/benefit/family/ev 중 적합한 것. 리뷰 내용에 맞게 4~5개 추출.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({ error: data.error?.message || 'API 오류' });
    }

    const txt = data.content?.[0]?.text || '';
    const jsonMatch = txt.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('JSON 없음');

    const result = JSON.parse(jsonMatch[0]);
    return res.status(200).json(result);

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
