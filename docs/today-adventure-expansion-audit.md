# 오늘의 모험가 — 레벨 100 확장 전 구조 분석

기준 커밋 `32d8329`. 코드 · SQL · 그림 · 점검 스크립트를 읽고 확인한 것만 적었다. 확인하지 못한 것은 `확인 필요` 로 표시했다.

## 1. 지금 구조
| 부분 | 어디 | 하는 일 |
|---|---|---|
| 숫자의 원본 | `games/today-adventure/balance.js` | 레벨 · 몬스터 · 던전 · 확률 · 가격. 화면이 그대로 읽는다 |
| 서버 설정 | `scripts/today-adventure/build-sql.js` → `config.sql` | 위 숫자를 `adventure.config` 한 줄로 옮긴다 |
| 전투 계산 | `battle.js` ↔ SQL `adventure.replay` | 0.1초 단위 정수 계산. 화면은 누른 기록만 보내고 서버가 다시 돌린다 |
| 서버 입구 | `public.adv_call(action, id, args)` | 사람마다 한 줄로 세움 · 요청 번호 중복 제거 · 1분 횟수 제한 |
| 표 | `adventure.*` | RLS 켜짐. 브라우저는 자기 줄 읽기만 되고 쓰지 못한다 |
| 화면 | `game.js` `grow.js` `world.js` `stage.js` `art.js` `story.js` | 창 · 땅 · 전투 · 그림 |

## 2. 지시서와 실제 코드의 차이
| 지시서 | 실제 | 처리 |
|---|---|---|
| 몬스터 144종 | 확장 전 이미 120종 (보통 80 · 정예 20 · 희귀 20) | 같은 규칙으로 12곳에 6종씩 72종을 더해 **192종**. 목표보다 많다 |
| 던전 80층 · 지역 8 · 사냥터 32 | 50층 · 5 · 20 | 지시서대로 80 · 8 · 32 |
| 무한의 탑 | 이미 500층 | 층수는 그대로, 보스만 8종이 돌아가며 나온다. 50층까지는 예전과 같은 결과 |
| 레벨 80 | `maxLevel` 과 경험치 표 두 곳 | 1~80 표는 한 글자도 바꾸지 않고 뒤에 20칸을 이음 |

## 3. 레벨 80 · 지역 5개로 묶여 있던 곳
| 곳 | 묶인 방식 |
|---|---|
| `balance.js` | `maxLevel`, `zones` · `fields` · `bosses` · `dungeons`, 몬스터 번호에서 보스 시작 번호(`bossId`) |
| `schema.sql` | 던전 목록 `generate_series(0, 4)`, 입장 `z between 0 and 4`, 희귀 전용 장비 `5 + zone`, 함께 보스 `% 5` |
| `grow.sql` | 탑 보스 · 도감 · 보스 전용 장비를 지역 번호로 셈 |
| `game.js` | 지도 이름표 자리, 다음 층, 이야기 장 번호, 업적 |
| `grow.js` | 도감 쪽 번호, 전용 장비 안내, 확률 창 |
| `art.js` · `art-scenes.js` · `worldmap.webp` | 장비 단계 빛깔, 던전 배경, 지도 그림 |
| `world.js` | 마지막 사냥터의 북쪽 문, 땅 이름 |

## 4. 새로 더할 때 고칠 곳
- **지역 · 사냥터 · 몬스터 · 던전**: `balance.js` 의 `zones` `fields` `KIND2` `bosses` → `node build-sql.js` → 땅은 `art/fields.py`, 몬스터 모양은 `art/mobs5.py`, 굽기 `art/zone5.sh`, 지도 자리는 `game.js` 의 `SPOT`.
- 이미 있는 몬스터 번호 0~119 와 사냥터 번호 0~19 는 그대로 두고 **뒤에만** 더한다. 보스 번호는 저장되지 않아 밀려도 된다.

## 5. DB · 서버 함수 · 화면에서 바뀌는 것
- 더하기: 표 `relics` `special_records`, 칸 `explore.by_mob` `dungeon_records.boss`. 지우거나 뜻을 바꾸는 칸은 없다.
- 고치는 함수: `replay` `field_win`(몬스터별 수) `finish` `enter` `raid_boss` `recalc` `codex_json` `grow_json` `act` `snapshot` `restore`.
- 새 함수: `give_relic` `special_foe` `special_floor` `puzzle` `special_json` `special_win`.
- 화면: 지도 · 도감(세트 8쪽 · 전용 9쪽 · 몬스터 10쪽) · 캐릭터 → 유물 · 던전 → 특별 탐험 · 장비 창의 미리 보기.

## 6. 위험과 막는 방법
| 위험 | 막는 방법 |
|---|---|
| 옛 화면이 새 서버와 다르게 계산 | `version` 3. 번호가 다르면 서버가 아무것도 바꾸지 않고 새로고침하게 한다 |
| 1~50층 결과가 달라짐 | 새 재주는 값이 있을 때만 돈다. 예전 50층 숫자가 같은지 비교하고, 화면 = 서버를 다시 돌려 확인 |
| 기존 캐릭터 손상 | `test-upgrade.js`: 옛 커밋으로 만든 캐릭터에 새 SQL 을 두 번 올리고 모든 표의 옛 칸을 비교 |
| 유물 · 숨은 곳 보상 중복 | 사람마다 줄 세우기 + 요청 번호 + 기본 키 |
| 느린 기기 | 땅은 화면 가까운 조각만 올리고, 떠난 사냥터는 내려놓는다 |

## 7. 확인 필요
- 실제 아이폰 · 갤럭시 기계에서의 초당 장면 수 (여기서는 크롬과 WebKit 의 화면 크기로만 본다).
- 사람이 많을 때의 서버 부담 (지금은 이용자가 적어 잰 값이 없다).

## 8. 점검 계획과 순서
숫자(`balance.js`) → 전투 두 벌 → SQL → 그림 → 화면 → 점검 → 배포. 점검 명령은 `scripts/today-adventure/GROWTH.md` 3장.
