# 연구 소개 전시 페이지

석사학위논문 「노출 보정 데이터셋의 편향에 따른 크로스 데이터셋 성능 비교 분석」(류준호, 부산대학교 정보융합공학과, 2027년 2월)을
일반 대학생 대상 전시용으로 소개하는 GitHub Pages 정적 페이지 (빌드 과정 없음, 외부 라이브러리 없음).

```
index.html
static/css/style.css
static/js/main.js     전후 비교 슬라이더, 흐름 애니메이션, 막대그래프, t-SNE 지도, 예시 갤러리
static/data.js        예시 목록·PSNR·t-SNE 좌표 (window.SITE_DATA)
static/ex/            예시 이미지 (cross: 크로스 데이터셋 16개, expert, group)
.nojekyll
```

`static/ex/` 와 `static/data.js` 는 `HVR_SSLE/Dataset_Encoder/make_webpage_assets_1216.py <이 폴더>` 로 다시 만든다.
CSS·JS 를 고치면 `index.html` 의 `?v=` 값을 바꿔 브라우저 캐시를 피한다.
`main` 브랜치에 push 하면 https://ryujunho.github.io/ 에 1~2분 뒤 반영된다.
