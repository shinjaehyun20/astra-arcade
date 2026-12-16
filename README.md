# ASTRA ARCADE

**[오락실 열기](https://shinjaehyun20.github.io/astra-arcade/)　·　[PC 오프라인판](https://github.com/shinjaehyun20/astra-arcade/releases/latest/download/astra-arcade-offline.zip)　·　[제작과 자동화](manual/production.md)　·　[여덟 편의 게임 설계](manual/games.md)**

![게임 선택 화면](manual/screens/lobby.jpg)

한 화면에서 혼자 또는 둘이 즐기는 오리지널 브라우저 게임 여덟 편. 아래 제목을 누르면 해당 게임이 선택된다. **게임 시작**을 누르고 곡, 직업, 경기 등을 고른다. 저장한 플레이가 있으면 **이어하기**를 선택한다.

|게임|한 판의 목표|같이 할 때|
|---|---|---|
|[BEAT SYNCHRON](https://shinjaehyun20.github.io/astra-arcade/#beat-synchron)|EDM, 록, K-pop풍 연주곡 세 곡의 4레인 콤보|점수 대결|
|[IRON DISTRICT](https://shinjaehyun20.github.io/astra-arcade/#iron-district)|비 내리는 수송로 네 구역을 돌파하고 열차 지키기|협동|
|[ECLIPSE](https://shinjaehyun20.github.io/astra-arcade/#eclipse)|직업 세 가지, 다섯 방의 장비 선택과 월식의 보스|협동|
|[NEON BREACH](https://shinjaehyun20.github.io/astra-arcade/#neon-breach)|두 SF 경기장에서 드론 정지 또는 상대 코어 소진|좌우 화면 분할 대전|
|[ORBITAL WAR](https://shinjaehyun20.github.io/astra-arcade/#orbital-war)|함선에서 전장으로 이어지는 ARK 07 작전, 세 문명과 아홉 거점|협동 또는 대전|
|[ZERO IMPACT](https://shinjaehyun20.github.io/astra-arcade/#zero-impact)|세 격투가의 연속기와 필살기, 두 라운드 먼저 따기|대전|
|[APEX DRIVE](https://shinjaehyun20.github.io/astra-arcade/#apex-drive)|서울 한강, 강원 산길, 서킷, 스위스 알프스를 달려 차량 구매와 튜닝|화면 분할 대전|
|[STREET LEAGUE](https://shinjaehyun20.github.io/astra-arcade/#street-league)|농구, 축구, 테니스 중 하나를 골라 5점 먼저 따기|대전|

| | |
|---|---|
|![리듬 게임](manual/screens/0.jpg)|![횡스크롤 액션](manual/screens/1.jpg)|
|![월식의 던전](manual/screens/2.jpg)|![궤도 정거장](manual/screens/station.jpg)|
|![궤도 전쟁 오프닝](manual/screens/signal.jpg)|![실시간 함대 이동](manual/screens/fleet.jpg)|
|![옥상 격투](manual/screens/5.jpg)|![알프스 레이싱](manual/screens/6.jpg)|
|![해변 농구](manual/screens/7.jpg)|![네온 시티](manual/screens/3.jpg)|

## 조작

- **로비**에서 ← → 로 작품을 고르고 ↑ ↓ 로 인원을 바꾼 뒤 Enter를 누른다. 패드는 방향키, A 선택, B 뒤로, Start 빠른 시작, Y 설정을 쓴다. 로비에서 50초 동안 입력이 없으면 자동 시연한다.
- **1P**는 WASD와 F G H T, **2P**는 방향키와 J K L I. 패드의 네 동작은 기본 A B X Y 순서다. 오른쪽 위 톱니바퀴에서 프로필과 키를 설정한다. Esc 또는 Start로 일시정지한다. 레이싱은 차고를 거쳐 로비로 돌아올 수 있다.
- 휴대폰에서는 터치 1인 플레이를 지원한다. 화면을 가로로 돌리면 전장이 넓어진다. 두 명은 같은 PC의 키보드나 연결된 패드를 쓴다. 온라인 대전은 지원하지 않는다.
- **OFFLINE READY**가 뜬 뒤 같은 브라우저에서 재실행할 수 있다. 자동 저장은 현재 브라우저의 로컬 저장소를 사용한다. 두 프로필과 인원 모드를 같게 선택해야 이전 진행을 찾을 수 있다.
- [인터넷 없는 PC와 키오스크 시작 방법](OFFLINE.md) · [재현 명령과 검증 범위](manual/production.md) · [배포 이력](CHANGELOG.md)

## 개발자용 빠른 시작

```sh
npm ci
python -m pip install -r requirements.txt
python -m playwright install chromium
python tools/reproduce.py --zip
python tools/serve.py
```

이미 빌드된 `docs/`를 그대로 실행한다면 마지막 명령만 필요하다. 개발할 때는 `src/`, `apex/src/`, `art/`를 수정하고 `npm run build`로 배포본을 다시 만든다. 게임은 Canvas 2D, Three.js, Web Audio로 실행된다. [의존 라이브러리와 글꼴 고지](docs/THIRD-PARTY.txt)와 [원화 제작 프롬프트](art/prompts.json)를 함께 보관한다.
