# 한 판 AI

브라우저에서 AI와 끝말잇기, 스무고개와 15고개를 하는 게임입니다. 세 게임 각각 15단계가 있으며, 스무고개와 15고개에서는 사용자가 맞히거나 직접 문제를 낼 수 있습니다. 서버나 API 키 없이 단어 목록과 추리 알고리즘을 사용합니다. AI는 대화형 언어 모델이 아닌 게임 탐색 알고리즘입니다.

단어 목록은 [han-dle/pd-korean-noun-list-for-wordles](https://github.com/han-dle/pd-korean-noun-list-for-wordles)의 CC0 데이터를 가공해 사용합니다. 목록은 모든 국어 낱말을 포괄하지 않으며, 일부 낱말이 누락되거나 사전과 다를 수 있습니다.

테스트: `node --test tests/*.test.mjs`
