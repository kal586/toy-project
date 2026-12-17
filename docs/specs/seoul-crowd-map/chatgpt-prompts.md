# ChatGPT로 대표 이미지 만들기

ChatGPT에 메시지 **4번**을 보내 118개 지역의 대표 이미지를 받는 방법이다. 한 장에 지역 29–30곳을 6열 5행으로 담고, 받은 그림은 에이전트가 `scripts/split-place-grids.ts`로 지역별로 잘라 `images/POI###.png`로 저장한다. 그림체 규칙은 [map-visual-style](../../decisions/map-visual-style.md)을 따르고, 샘플 3곳(POI008, POI060, POI120)은 샘플 파일을 그대로 쓴다.

## 순서

1. ChatGPT에서 새 대화를 연다.
2. `style-samples/`의 `b-gyeongbokgung.png`, `b-gwangjang.png`, `b-seokchon.png` 세 장을 첨부하고 **요청 1**의 코드 블록 글을 붙여 넣어 보낸다.
3. 그림이 나오면 같은 대화에서 요청 2, 3, 4를 하나씩 보낸다. 샘플은 다시 첨부하지 않는다.
4. 받은 그림은 ChatGPT가 정한 파일 이름 그대로 `docs/specs/seoul-crowd-map/images/grids/`에 저장한다. 이름을 바꾸거나 순서를 기억할 필요는 없다. 에이전트가 그림 내용을 보고 어느 요청인지 맞춘다.
5. 에이전트에게 저장했다고 알린다. 에이전트가 자르고, 칸마다 맞는 지역이 그려졌는지 확인해서 틀린 지역 목록을 알려 준다.

## 알아 둘 점

- 무료 플랜은 하루에 만들 수 있는 이미지 수가 정해져 있다(공개된 숫자는 없고 하루 2–3장이라는 보고가 많다). 한도에 걸리면 ChatGPT가 다시 쓸 수 있는 시각을 알려 주므로, 그 뒤 같은 대화에서 다음 요청을 보낸다. 요청 횟수는 그대로 4번이다.
- 가로 1536px 그림을 6열로 나누므로 지역 한 곳이 약 200px다. 지도 마커에는 충분하지만 지역 상세의 큰 이미지에서는 샘플보다 흐리다.
- 한 장에 묘사가 30개라 몇 곳은 다르게 그려지거나 순서가 밀릴 수 있다. 틀린 지역은 [image-prompts.md](image-prompts.md)의 낱장 프롬프트로 그 지역만 따로 다시 만든다.
- ChatGPT가 정사각형이나 세로 그림을 주거나 격자 모양이 달라도 괜찮다. 스크립트가 흰 틈을 찾아 자르고, 칸 순서가 맞는지는 에이전트가 눈으로 확인한다.

## 요청 1 / 4

| 칸 | POI | 지역 |
|---|---|---|
| 1행 1열 | POI001 | 강남 MICE 관광특구 |
| 1행 2열 | POI002 | 동대문 관광특구 |
| 1행 3열 | POI003 | 명동 관광특구 |
| 1행 4열 | POI004 | 이태원 관광특구 |
| 1행 5열 | POI005 | 잠실 관광특구 |
| 1행 6열 | POI006 | 종로·청계 관광특구 |
| 2행 1열 | POI007 | 홍대 관광특구 |
| 2행 2열 | POI009 | 광화문·덕수궁 |
| 2행 3열 | POI010 | 보신각 |
| 2행 4열 | POI011 | 서울 암사동 유적 |
| 2행 5열 | POI012 | 창덕궁·종묘 |
| 2행 6열 | POI013 | 가산디지털단지역 |
| 3행 1열 | POI014 | 강남역 |
| 3행 2열 | POI015 | 건대입구역 |
| 3행 3열 | POI016 | 고덕역 |
| 3행 4열 | POI017 | 고속터미널역 |
| 3행 5열 | POI018 | 교대역 |
| 3행 6열 | POI019 | 구로디지털단지역 |
| 4행 1열 | POI020 | 구로역 |
| 4행 2열 | POI021 | 군자역 |
| 4행 3열 | POI023 | 대림역 |
| 4행 4열 | POI024 | 동대문역 |
| 4행 5열 | POI025 | 뚝섬역 |
| 4행 6열 | POI026 | 미아사거리역 |
| 5행 1열 | POI027 | 발산역 |
| 5행 2열 | POI029 | 사당역 |
| 5행 3열 | POI030 | 삼각지역 |
| 5행 4열 | POI031 | 서울대입구역 |
| 5행 5열 | POI032 | 서울식물원·마곡나루역 |
| 5행 6열 | POI033 | 서울역 |

```
Keep exactly the art style of the three attached reference images: cute isometric diorama on a small square tile of land, miniature model, 45-degree isometric view, soft pastel palette, clean smooth 3D render, tilt-shift toy look, soft global illumination.
Create ONE wide landscape image (3:2, 1536x1024) containing 30 separate small dioramas arranged in a grid of 6 columns and 5 rows.
Every diorama is the same size, centered in its own cell, fully inside the cell, with wide plain white gaps between neighbors. Nothing crosses into another cell.
Plain pure white background. No borders, no grid lines, no numbers, no text, no letters, no labels, no logos, no signage.
Each cell must show only its own place below, in this exact order (rows from top to bottom, each row left to right):

Row 1:
1. a large modern glass convention center with an open plaza and a giant open-book sculpture, a traditional temple roof peeking beside it
2. tall wholesale fashion mall buildings with clothing racks and lively night market stalls in front
3. a narrow shopping street with cosmetic shops and street food carts, a red-brick gothic cathedral spire behind
4. a hilly street lined with colorful international restaurants and rooftop terraces
5. an amusement park with a fairy-tale castle and a looping roller coaster beside a small lake
6. a stream walkway sunk below street level with stepping stones and lanterns, old downtown buildings on both sides

Row 2:
1. a lively youth street with a small busking stage, colorful murals, and indie shops
2. a grand traditional Korean palace gate with a double tiled roof, and a stone-wall walking path with ginkgo trees beside it
3. a two-story traditional Korean bell pavilion holding a large bronze bell
4. prehistoric Neolithic thatched pit houses on a grassy field
5. a traditional palace garden pavilion beside a square lotus pond, and a long low royal shrine hall behind
6. modern glass office towers and outlet mall buildings around a metro entrance

Row 3:
1. a busy crossroads with tall glass towers, blank large screens, and metro exit stairs
2. a university campus gate beside a small lake, a food street, and an elevated metro track
3. a calm residential apartment complex with trees and a metro entrance
4. a large express bus terminal with intercity buses and an underground shopping mall entrance
5. a metro entrance next to a small university campus and office buildings
6. modern office towers around an elevated metro station

Row 4:
1. a rail station with several tracks and a department store building next to it
2. a metro entrance among low commercial buildings and a train depot yard
3. a Chinatown street with red lanterns and food stalls under an elevated metro line
4. an old fortress city gate with a curved tiled roof, a metro entrance nearby
5. an elevated metro station beside a forest park and small cafes
6. a crossroads with a department store building and a metro entrance

Row 5:
1. a new town street with a large hospital building and a metro entrance
2. a busy transfer station crossroads with bus stops and a green hill behind
3. an old street with a large memorial museum building and casual eateries
4. a sloping street with cafes leading up to a mountain campus gate
5. a large glass botanical greenhouse dome beside a lake
6. a historic red-brick railway station with a green dome next to a modern glass station building
```

## 요청 2 / 4

| 칸 | POI | 지역 |
|---|---|---|
| 1행 1열 | POI034 | 선릉역 |
| 1행 2열 | POI035 | 성신여대입구역 |
| 1행 3열 | POI036 | 수유역 |
| 1행 4열 | POI037 | 신논현역·논현역 |
| 1행 5열 | POI038 | 신도림역 |
| 1행 6열 | POI039 | 신림역 |
| 2행 1열 | POI040 | 신촌·이대역 |
| 2행 2열 | POI041 | 양재역 |
| 2행 3열 | POI042 | 역삼역 |
| 2행 4열 | POI043 | 연신내역 |
| 2행 5열 | POI044 | 오목교역·목동운동장 |
| 2행 6열 | POI045 | 왕십리역 |
| 3행 1열 | POI046 | 용산역 |
| 3행 2열 | POI047 | 이태원역 |
| 3행 3열 | POI048 | 장지역 |
| 3행 4열 | POI049 | 장한평역 |
| 3행 5열 | POI050 | 천호역 |
| 3행 6열 | POI051 | 총신대입구(이수)역 |
| 4행 1열 | POI052 | 충정로역 |
| 4행 2열 | POI053 | 합정역 |
| 4행 3열 | POI054 | 혜화역 |
| 4행 4열 | POI055 | 홍대입구역(2호선) |
| 4행 5열 | POI056 | 회기역 |
| 4행 6열 | POI058 | 가락시장 |
| 5행 1열 | POI059 | 가로수길 |
| 5행 2열 | POI061 | 김포공항 |
| 5행 3열 | POI063 | 노량진 |
| 5행 4열 | POI064 | 덕수궁길·정동길 |
| 5행 5열 | POI066 | 북촌한옥마을 |
| 5행 6열 | POI067 | 서촌 |

```
Same art style as before (the three reference images). Next batch.
Create ONE wide landscape image (3:2, 1536x1024) containing 30 separate small dioramas arranged in a grid of 6 columns and 5 rows.
Every diorama is the same size, centered in its own cell, fully inside the cell, with wide plain white gaps between neighbors. Nothing crosses into another cell.
Plain pure white background. No borders, no grid lines, no numbers, no text, no letters, no labels, no logos, no signage.
Each cell must show only its own place below, in this exact order (rows from top to bottom, each row left to right):

Row 1:
1. a royal burial mound in a pine forest surrounded by office towers
2. a university street with small shops and a metro entrance
3. a market street with a rocky mountain in the background
4. a street of furniture showrooms and office towers
5. a huge transfer station with a tall shopping mall tower
6. a street of Korean sausage (sundae) restaurants beside a small stream

Row 2:
1. university gates and a busy student street with cafes
2. an office crossroads with a citizens' forest nearby
3. office towers and a startup building around a metro entrance
4. a local market street with mountains behind
5. a sports stadium beside a high-rise apartment complex
6. a large station mall building with several rail lines crossing

Row 3:
1. a large railway station with a big shopping mall and an electronics market
2. an international street with a white mosque with domes on a hill
3. a large shopping mall complex and new apartments
4. used car market lots filled with parked cars
5. a crossroads with a department store and a traditional market
6. a transfer station with a cozy cafe street

Row 4:
1. an old church building among office buildings
2. a modern riverside mall and cozy cafes near a river bridge
3. a theater street with small playhouses and a red-brick park
4. a long linear park built on an old railway, with a young people's street beside it
5. a university campus with a gothic stone building and a cheap eats street
6. a large wholesale produce market with fruit crates and small trucks

Row 5:
1. a tree-lined boutique street with ginkgo trees and cafes
2. an airport terminal with an airplane parked at the gate
3. a fish market with seafood tanks, and study academy buildings behind
4. a stone-wall walking path with ginkgo trees and an old red-brick church
5. a hillside alley of traditional hanok houses with tiled roofs
6. a small alley with hanok cafes and a rocky mountain behind
```

## 요청 3 / 4

| 칸 | POI | 지역 |
|---|---|---|
| 1행 1열 | POI068 | 성수카페거리 |
| 1행 2열 | POI070 | 쌍문역 |
| 1행 3열 | POI071 | 압구정로데오거리 |
| 1행 4열 | POI072 | 여의도 |
| 1행 5열 | POI073 | 연남동 |
| 1행 6열 | POI074 | 영등포 타임스퀘어 |
| 2행 1열 | POI076 | 용리단길 |
| 2행 2열 | POI077 | 이태원 앤틱가구거리 |
| 2행 3열 | POI078 | 인사동 |
| 2행 4열 | POI079 | 창동 신경제 중심지 |
| 2행 5열 | POI080 | 청담동 명품거리 |
| 2행 6열 | POI081 | 청량리 제기동 일대 전통시장 |
| 3행 1열 | POI082 | 해방촌·경리단길 |
| 3행 2열 | POI083 | DDP(동대문디자인플라자) |
| 3행 3열 | POI084 | DMC(디지털미디어시티) |
| 3행 4열 | POI085 | 강서한강공원 |
| 3행 5열 | POI086 | 고척돔 |
| 3행 6열 | POI087 | 광나루한강공원 |
| 4행 1열 | POI088 | 광화문광장 |
| 4행 2열 | POI089 | 국립중앙박물관·용산가족공원 |
| 4행 3열 | POI090 | 난지한강공원 |
| 4행 4열 | POI091 | 남산공원 |
| 4행 5열 | POI092 | 노들섬 |
| 4행 6열 | POI093 | 뚝섬한강공원 |
| 5행 1열 | POI094 | 망원한강공원 |
| 5행 2열 | POI095 | 반포한강공원 |
| 5행 3열 | POI096 | 북서울꿈의숲 |
| 5행 4열 | POI098 | 서리풀공원·몽마르뜨공원 |
| 5행 5열 | POI100 | 서울대공원 |

```
Same art style as before (the three reference images). Next batch.
Create ONE wide landscape image (3:2, 1536x1024) containing 29 separate small dioramas arranged in a grid of 6 columns and 5 rows.
Every diorama is the same size, centered in its own cell, fully inside the cell, with wide plain white gaps between neighbors. Nothing crosses into another cell. Leave the bottom-right cell completely empty.
Plain pure white background. No borders, no grid lines, no numbers, no text, no letters, no labels, no logos, no signage.
Each cell must show only its own place below, in this exact order (rows from top to bottom, each row left to right):

Row 1:
1. converted red-brick factory buildings turned into cafes
2. a residential street with neighborhood shops and a rocky mountain behind
3. an upscale fashion street with luxury boutiques
4. a financial district with skyscrapers, including a golden glass tower, beside a river
5. a linear park on an old railway with a picnic lawn and cafes
6. a large shopping mall with a glass atrium

Row 2:
1. a retro alley with small restaurants near office buildings
2. antique furniture shops with vintage chairs and cabinets on the sidewalk
3. a traditional craft street with tea houses and a spiral-ramp shopping building
4. a culture complex built from colorful stacked shipping containers
5. elegant luxury flagship boutiques with stylish facades
6. a herbal medicine market with ginseng bundles and stalls

Row 3:
1. a steep hill alley with rooftop cafes and a tall tower on a mountain in the distance
2. a curvy silver futuristic building with a field of glowing white roses
3. media company towers around a large broadcasting plaza
4. a riverside wetland with reeds and birds
5. a domed baseball stadium
6. a riverside park with bike paths and a bridge

Row 4:
1. a city plaza with a seated king statue, a standing admiral statue, and fountains
2. a large modern museum building with a reflecting pond
3. a riverside camping ground with small tents
4. a green hill with a tall broadcasting tower on top and a cable car
5. a small island in a river with a concert hall and a lawn
6. a riverside outdoor swimming pool and a water ski dock

Row 5:
1. a riverside lawn with picnic mats and a bridge
2. a bridge with a rainbow fountain and floating islands
3. a park with an observation tower and a lotus pond
4. a forest hill park with rabbits and walking trails
5. a zoo entrance with a giraffe and an elephant
```

## 요청 4 / 4

| 칸 | POI | 지역 |
|---|---|---|
| 1행 1열 | POI101 | 서울숲공원 |
| 1행 2열 | POI102 | 아차산 |
| 1행 3열 | POI103 | 양화한강공원 |
| 1행 4열 | POI104 | 어린이대공원 |
| 1행 5열 | POI105 | 여의도한강공원 |
| 1행 6열 | POI106 | 월드컵공원 |
| 2행 1열 | POI107 | 응봉산 |
| 2행 2열 | POI108 | 이촌한강공원 |
| 2행 3열 | POI109 | 잠실종합운동장 |
| 2행 4열 | POI110 | 잠실한강공원 |
| 2행 5열 | POI111 | 잠원한강공원 |
| 2행 6열 | POI112 | 청계산 |
| 3행 1열 | POI114 | 북창동 먹자골목 |
| 3행 2열 | POI115 | 남대문시장 |
| 3행 3열 | POI116 | 익선동 |
| 3행 4열 | POI117 | 신정네거리역 |
| 3행 5열 | POI118 | 잠실새내역 |
| 3행 6열 | POI119 | 잠실역 |
| 4행 1열 | POI121 | 송리단길·호수단길 |
| 4행 2열 | POI122 | 신촌 스타광장 |
| 4행 3열 | POI123 | 보라매공원 |
| 4행 4열 | POI124 | 서대문독립공원 |
| 4행 5열 | POI125 | 안양천 |
| 4행 6열 | POI126 | 여의서로 |
| 5행 1열 | POI127 | 올림픽공원 |
| 5행 2열 | POI128 | 홍제폭포 |
| 5행 3열 | POI129 | 송현녹지광장 |
| 5행 4열 | POI130 | 시의회 앞 |
| 5행 5열 | POI131 | 숭례문 |

```
Same art style as before (the three reference images). Next batch.
Create ONE wide landscape image (3:2, 1536x1024) containing 29 separate small dioramas arranged in a grid of 6 columns and 5 rows.
Every diorama is the same size, centered in its own cell, fully inside the cell, with wide plain white gaps between neighbors. Nothing crosses into another cell. Leave the bottom-right cell completely empty.
Plain pure white background. No borders, no grid lines, no numbers, no text, no letters, no labels, no logos, no signage.
Each cell must show only its own place below, in this exact order (rows from top to bottom, each row left to right):

Row 1:
1. a forest park with a deer enclosure and ponds
2. a low mountain trail with ancient fortress ruins and a sunrise view
3. a riverside park with a bridge and a small garden island
4. a children's park with zoo animals and amusement rides
5. a riverside lawn with picnic mats, rental bikes, and a cruise boat on the river
6. a hill park covered in silver grass fields

Row 2:
1. a small rocky hill covered in yellow forsythia flowers overlooking a river
2. a quiet riverside park with reeds and a lawn
3. an Olympic main stadium and a baseball stadium side by side
4. a riverside park with a ferry dock
5. a riverside park with an outdoor swimming pool and trees
6. a mountain trail entrance with small restaurants

Row 3:
1. a food alley with Korean barbecue restaurants and outdoor tables
2. a busy traditional market with stalls beside an old fortress gate
3. a narrow hanok alley with trendy cafes and string lights
4. a residential crossroads with a metro entrance
5. a food street near a sports stadium
6. a huge mall and station complex with a very tall slender tower

Row 4:
1. cozy cafe streets beside a lake
2. a small plaza with an outdoor stage
3. a park with an old airplane on display and a pond
4. a stone memorial arch gate and an old red-brick prison building
5. a stream with walking paths and cherry trees
6. a road under a tunnel of cherry blossom trees along a river

Row 5:
1. a park with a large monumental peace gate and a lone tree on a grassy hill
2. an artificial waterfall on a rock cliff with a cafe below
3. an open green lawn plaza with flower fields
4. a classic stone city council building with a small plaza
5. an old fortress gate with a double tiled roof on a stone base
```
