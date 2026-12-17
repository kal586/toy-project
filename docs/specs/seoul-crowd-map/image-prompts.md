# 대표 이미지 생성 프롬프트

121개 지역의 대표 이미지를 같은 그림체로 만들기 위한 프롬프트다. 그림체 규칙은 [map-visual-style](../../decisions/map-visual-style.md)이 정하고, 기준 샘플은 `style-samples/b-*.png`다.

## 만드는 법

118곳을 한꺼번에 만드는 절차는 [chatgpt-prompts.md](chatgpt-prompts.md)(ChatGPT 메시지 4번, 기본 방법)와 [image-generation.md](image-generation.md)(Cloudflare 무료 API, 대안)에 있다. 한 지역만 따로 만들거나 다시 만들 때는 다음과 같이 한다.

한 장마다 아래 세 부분을 이 순서로 이어 붙인다. 스타일과 공통 조건은 글자 하나도 바꾸지 않는다.

1. 스타일

```
A cute isometric diorama on a small square tile of land, miniature model, 45-degree isometric view, soft pastel palette, clean smooth 3D render, tilt-shift toy look, soft global illumination.
```

2. 장소: 아래 표의 `Subject` 문장

3. 공통 조건

```
Square 1:1 image, single isolated object centered, plain pure white background, no ground shadow beyond a soft contact shadow, same 3/4 top-down camera angle, no text, no letters, no logos, no signage, no people faces in detail.
```

- 파일 이름은 POI 코드로 저장한다. 예: `POI014.png`
- 실제 회사 이름, 상표, 캐릭터는 프롬프트에 넣지 않는다. 결과에 글자나 로고가 보이면 다시 생성한다.
- 이미 만든 샘플 `b-gyeongbokgung.png`(POI008), `b-gwangjang.png`(POI060), `b-seokchon.png`(POI120)는 이름만 바꿔 그대로 써도 된다.

## 지역별 Subject

| POI | 지역 | Subject |
|---|---|---|
| POI001 | 강남 MICE 관광특구 | Subject: a large modern glass convention center with an open plaza and a giant open-book sculpture, a traditional temple roof peeking beside it. |
| POI002 | 동대문 관광특구 | Subject: tall wholesale fashion mall buildings with clothing racks and lively night market stalls in front. |
| POI003 | 명동 관광특구 | Subject: a narrow shopping street with cosmetic shops and street food carts, a red-brick gothic cathedral spire behind. |
| POI004 | 이태원 관광특구 | Subject: a hilly street lined with colorful international restaurants and rooftop terraces. |
| POI005 | 잠실 관광특구 | Subject: an amusement park with a fairy-tale castle and a looping roller coaster beside a small lake. |
| POI006 | 종로·청계 관광특구 | Subject: a stream walkway sunk below street level with stepping stones and lanterns, old downtown buildings on both sides. |
| POI007 | 홍대 관광특구 | Subject: a lively youth street with a small busking stage, colorful murals, and indie shops. |
| POI008 | 경복궁 | Subject: Gyeongbokgung Palace main hall in Seoul, traditional Korean wooden hall with curved dark tiled roof, red pillars and dancheong patterns, stone courtyard steps. |
| POI009 | 광화문·덕수궁 | Subject: a grand traditional Korean palace gate with a double tiled roof, and a stone-wall walking path with ginkgo trees beside it. |
| POI010 | 보신각 | Subject: a two-story traditional Korean bell pavilion holding a large bronze bell. |
| POI011 | 서울 암사동 유적 | Subject: prehistoric Neolithic thatched pit houses on a grassy field. |
| POI012 | 창덕궁·종묘 | Subject: a traditional palace garden pavilion beside a square lotus pond, and a long low royal shrine hall behind. |
| POI013 | 가산디지털단지역 | Subject: modern glass office towers and outlet mall buildings around a metro entrance. |
| POI014 | 강남역 | Subject: a busy crossroads with tall glass towers, blank large screens, and metro exit stairs. |
| POI015 | 건대입구역 | Subject: a university campus gate beside a small lake, a food street, and an elevated metro track. |
| POI016 | 고덕역 | Subject: a calm residential apartment complex with trees and a metro entrance. |
| POI017 | 고속터미널역 | Subject: a large express bus terminal with intercity buses and an underground shopping mall entrance. |
| POI018 | 교대역 | Subject: a metro entrance next to a small university campus and office buildings. |
| POI019 | 구로디지털단지역 | Subject: modern office towers around an elevated metro station. |
| POI020 | 구로역 | Subject: a rail station with several tracks and a department store building next to it. |
| POI021 | 군자역 | Subject: a metro entrance among low commercial buildings and a train depot yard. |
| POI023 | 대림역 | Subject: a Chinatown street with red lanterns and food stalls under an elevated metro line. |
| POI024 | 동대문역 | Subject: an old fortress city gate with a curved tiled roof, a metro entrance nearby. |
| POI025 | 뚝섬역 | Subject: an elevated metro station beside a forest park and small cafes. |
| POI026 | 미아사거리역 | Subject: a crossroads with a department store building and a metro entrance. |
| POI027 | 발산역 | Subject: a new town street with a large hospital building and a metro entrance. |
| POI029 | 사당역 | Subject: a busy transfer station crossroads with bus stops and a green hill behind. |
| POI030 | 삼각지역 | Subject: an old street with a large memorial museum building and casual eateries. |
| POI031 | 서울대입구역 | Subject: a sloping street with cafes leading up to a mountain campus gate. |
| POI032 | 서울식물원·마곡나루역 | Subject: a large glass botanical greenhouse dome beside a lake. |
| POI033 | 서울역 | Subject: a historic red-brick railway station with a green dome next to a modern glass station building. |
| POI034 | 선릉역 | Subject: a royal burial mound in a pine forest surrounded by office towers. |
| POI035 | 성신여대입구역 | Subject: a university street with small shops and a metro entrance. |
| POI036 | 수유역 | Subject: a market street with a rocky mountain in the background. |
| POI037 | 신논현역·논현역 | Subject: a street of furniture showrooms and office towers. |
| POI038 | 신도림역 | Subject: a huge transfer station with a tall shopping mall tower. |
| POI039 | 신림역 | Subject: a street of Korean sausage (sundae) restaurants beside a small stream. |
| POI040 | 신촌·이대역 | Subject: university gates and a busy student street with cafes. |
| POI041 | 양재역 | Subject: an office crossroads with a citizens' forest nearby. |
| POI042 | 역삼역 | Subject: office towers and a startup building around a metro entrance. |
| POI043 | 연신내역 | Subject: a local market street with mountains behind. |
| POI044 | 오목교역·목동운동장 | Subject: a sports stadium beside a high-rise apartment complex. |
| POI045 | 왕십리역 | Subject: a large station mall building with several rail lines crossing. |
| POI046 | 용산역 | Subject: a large railway station with a big shopping mall and an electronics market. |
| POI047 | 이태원역 | Subject: an international street with a white mosque with domes on a hill. |
| POI048 | 장지역 | Subject: a large shopping mall complex and new apartments. |
| POI049 | 장한평역 | Subject: used car market lots filled with parked cars. |
| POI050 | 천호역 | Subject: a crossroads with a department store and a traditional market. |
| POI051 | 총신대입구(이수)역 | Subject: a transfer station with a cozy cafe street. |
| POI052 | 충정로역 | Subject: an old church building among office buildings. |
| POI053 | 합정역 | Subject: a modern riverside mall and cozy cafes near a river bridge. |
| POI054 | 혜화역 | Subject: a theater street with small playhouses and a red-brick park. |
| POI055 | 홍대입구역(2호선) | Subject: a long linear park built on an old railway, with a young people's street beside it. |
| POI056 | 회기역 | Subject: a university campus with a gothic stone building and a cheap eats street. |
| POI058 | 가락시장 | Subject: a large wholesale produce market with fruit crates and small trucks. |
| POI059 | 가로수길 | Subject: a tree-lined boutique street with ginkgo trees and cafes. |
| POI060 | 광장(전통)시장 | Subject: Gwangjang traditional market in Seoul, a cozy food stall with striped canvas awning, sizzling mung bean pancakes (bindaetteok) on a griddle, small stools. |
| POI061 | 김포공항 | Subject: an airport terminal with an airplane parked at the gate. |
| POI063 | 노량진 | Subject: a fish market with seafood tanks, and study academy buildings behind. |
| POI064 | 덕수궁길·정동길 | Subject: a stone-wall walking path with ginkgo trees and an old red-brick church. |
| POI066 | 북촌한옥마을 | Subject: a hillside alley of traditional hanok houses with tiled roofs. |
| POI067 | 서촌 | Subject: a small alley with hanok cafes and a rocky mountain behind. |
| POI068 | 성수카페거리 | Subject: converted red-brick factory buildings turned into cafes. |
| POI070 | 쌍문역 | Subject: a residential street with neighborhood shops and a rocky mountain behind. |
| POI071 | 압구정로데오거리 | Subject: an upscale fashion street with luxury boutiques. |
| POI072 | 여의도 | Subject: a financial district with skyscrapers, including a golden glass tower, beside a river. |
| POI073 | 연남동 | Subject: a linear park on an old railway with a picnic lawn and cafes. |
| POI074 | 영등포 타임스퀘어 | Subject: a large shopping mall with a glass atrium. |
| POI076 | 용리단길 | Subject: a retro alley with small restaurants near office buildings. |
| POI077 | 이태원 앤틱가구거리 | Subject: antique furniture shops with vintage chairs and cabinets on the sidewalk. |
| POI078 | 인사동 | Subject: a traditional craft street with tea houses and a spiral-ramp shopping building. |
| POI079 | 창동 신경제 중심지 | Subject: a culture complex built from colorful stacked shipping containers. |
| POI080 | 청담동 명품거리 | Subject: elegant luxury flagship boutiques with stylish facades. |
| POI081 | 청량리 제기동 일대 전통시장 | Subject: a herbal medicine market with ginseng bundles and stalls. |
| POI082 | 해방촌·경리단길 | Subject: a steep hill alley with rooftop cafes and a tall tower on a mountain in the distance. |
| POI083 | DDP(동대문디자인플라자) | Subject: a curvy silver futuristic building with a field of glowing white roses. |
| POI084 | DMC(디지털미디어시티) | Subject: media company towers around a large broadcasting plaza. |
| POI085 | 강서한강공원 | Subject: a riverside wetland with reeds and birds. |
| POI086 | 고척돔 | Subject: a domed baseball stadium. |
| POI087 | 광나루한강공원 | Subject: a riverside park with bike paths and a bridge. |
| POI088 | 광화문광장 | Subject: a city plaza with a seated king statue, a standing admiral statue, and fountains. |
| POI089 | 국립중앙박물관·용산가족공원 | Subject: a large modern museum building with a reflecting pond. |
| POI090 | 난지한강공원 | Subject: a riverside camping ground with small tents. |
| POI091 | 남산공원 | Subject: a green hill with a tall broadcasting tower on top and a cable car. |
| POI092 | 노들섬 | Subject: a small island in a river with a concert hall and a lawn. |
| POI093 | 뚝섬한강공원 | Subject: a riverside outdoor swimming pool and a water ski dock. |
| POI094 | 망원한강공원 | Subject: a riverside lawn with picnic mats and a bridge. |
| POI095 | 반포한강공원 | Subject: a bridge with a rainbow fountain and floating islands. |
| POI096 | 북서울꿈의숲 | Subject: a park with an observation tower and a lotus pond. |
| POI098 | 서리풀공원·몽마르뜨공원 | Subject: a forest hill park with rabbits and walking trails. |
| POI100 | 서울대공원 | Subject: a zoo entrance with a giraffe and an elephant. |
| POI101 | 서울숲공원 | Subject: a forest park with a deer enclosure and ponds. |
| POI102 | 아차산 | Subject: a low mountain trail with ancient fortress ruins and a sunrise view. |
| POI103 | 양화한강공원 | Subject: a riverside park with a bridge and a small garden island. |
| POI104 | 어린이대공원 | Subject: a children's park with zoo animals and amusement rides. |
| POI105 | 여의도한강공원 | Subject: a riverside lawn with picnic mats, rental bikes, and a cruise boat on the river. |
| POI106 | 월드컵공원 | Subject: a hill park covered in silver grass fields. |
| POI107 | 응봉산 | Subject: a small rocky hill covered in yellow forsythia flowers overlooking a river. |
| POI108 | 이촌한강공원 | Subject: a quiet riverside park with reeds and a lawn. |
| POI109 | 잠실종합운동장 | Subject: an Olympic main stadium and a baseball stadium side by side. |
| POI110 | 잠실한강공원 | Subject: a riverside park with a ferry dock. |
| POI111 | 잠원한강공원 | Subject: a riverside park with an outdoor swimming pool and trees. |
| POI112 | 청계산 | Subject: a mountain trail entrance with small restaurants. |
| POI114 | 북창동 먹자골목 | Subject: a food alley with Korean barbecue restaurants and outdoor tables. |
| POI115 | 남대문시장 | Subject: a busy traditional market with stalls beside an old fortress gate. |
| POI116 | 익선동 | Subject: a narrow hanok alley with trendy cafes and string lights. |
| POI117 | 신정네거리역 | Subject: a residential crossroads with a metro entrance. |
| POI118 | 잠실새내역 | Subject: a food street near a sports stadium. |
| POI119 | 잠실역 | Subject: a huge mall and station complex with a very tall slender tower. |
| POI120 | 잠실롯데타워·석촌호수 | Subject: Seokchon Lake in Seoul, a small round lake with cherry blossom trees on the shore, and a tall slender tapering skyscraper behind it. |
| POI121 | 송리단길·호수단길 | Subject: cozy cafe streets beside a lake. |
| POI122 | 신촌 스타광장 | Subject: a small plaza with an outdoor stage. |
| POI123 | 보라매공원 | Subject: a park with an old airplane on display and a pond. |
| POI124 | 서대문독립공원 | Subject: a stone memorial arch gate and an old red-brick prison building. |
| POI125 | 안양천 | Subject: a stream with walking paths and cherry trees. |
| POI126 | 여의서로 | Subject: a road under a tunnel of cherry blossom trees along a river. |
| POI127 | 올림픽공원 | Subject: a park with a large monumental peace gate and a lone tree on a grassy hill. |
| POI128 | 홍제폭포 | Subject: an artificial waterfall on a rock cliff with a cafe below. |
| POI129 | 송현녹지광장 | Subject: an open green lawn plaza with flower fields. |
| POI130 | 시의회 앞 | Subject: a classic stone city council building with a small plaza. |
| POI131 | 숭례문 | Subject: an old fortress gate with a double tiled roof on a stone base. |
