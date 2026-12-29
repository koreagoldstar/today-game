# 오늘의 모험가 — 레벨 11부터의 긴 성장 (분석 · 점검 계획 · 이전 · 백업)

## 1. 지금 구조와 지켜야 할 것
- 화면은 정적 파일(Phaser), 서버는 Supabase 함수 `public.adv_call` 하나. 표는 `adventure` 안에 있고 RLS 가 켜져 있어 브라우저는 직접 쓸 수 없다.
- 보상 · 전투 결과는 서버가 다시 계산한다. `battle.js` 와 SQL `adventure.replay` 는 늘 같이 고친다.
- 요청마다 번호(uuid)가 있어 같은 요청을 다시 보내도 한 번만 처리된다.
- **레벨 10 이하는 능력 · 받는 정보 · 화면이 예전 그대로다.** 문턱은 `balance.js` 의 `grow.open`.

## 2. 더한 것
| 부분 | 어디 |
|---|---|
| 성기사 · 무투가 | `balance.js` jobs 3 · 4, `spells.js`, `assets/hero-*3*` · `*4*` |
| 복구 코드 (서버에는 지문만, 시도 횟수 제한) | `grow.sql` new_code · recover, `links` · `recover_tries` |
| 옵션 · 세트 · 보스 전용 장비 · 분해 · 잠금 · 초월 · 도감 · 명예의 전당 | `grow.sql` boost · act, `codex` · `firsts` |
| 특성 · 펫 · 연구 · 무한의 탑 · 주간 퀘스트 · 새 순위 | `grow.sql`, `pets` · `tower_records` |
| 운영자 통계 (이름 없는 합계) | `public.adv_stats` → `api/monitor.js` → 모니터실 |
| 주마다 캐릭터 사본 (네 주치) | `adventure.backups`, `snapshot` · `restore` |

확률과 값은 모두 `balance.js` 의 `grow` 에 있고, 화면의 확률 표도 같은 값을 읽는다.

## 3. 점검 (고친 뒤 모두 돌린다)
| 명령 | 보는 것 |
|---|---|
| `node scripts/today-adventure/test-server.js` | 예전 규칙 전부 · 화면 계산 = 서버 계산 |
| `node scripts/today-adventure/test-grow.js` | 새 성장 · 잠금 · 중복 · 확률 · 복구 · 사본 |
| `node scripts/today-adventure/test-upgrade.js` | 운영 중인 옛 서버(32d8329, 다음 배포 뒤에는 그 커밋으로)에 새 SQL 을 두 번 올려도 기존 캐릭터가 그대로 |
| `node scripts/test-today-adventure.js` | 예전 화면 전부 + 새 직업 (이름을 주면 그것만) |
| `node scripts/today-adventure/test-world.js` | 레벨 100 · 새 지역 · 유물 · 특별 탐험 · 숨겨진 곳 · 권한 |
| `node scripts/test-today-adventure-world.js <phone · small · land · tablet · tabland · pc> [그림 폴더] [사냥터] [a · b · c]` | 레벨 100 화면을 기기마다 |
| `node scripts/test-today-adventure-grow.js` | 새 화면 전부 (휴대폰 · 태블릿 · PC) |
| `node scripts/test-monitor.js` | 모니터실 |

화면 점검에는 `dev-server.js`(3457)와 파일 서버(3456)가 켜져 있어야 한다.

## 4. 운영 서버에 올리는 순서
1. 사본: Supabase 에서 `profiles · characters · inventory · equipment · dungeon_records` 를 `adventure_backup_<날짜>` 스키마로 `create table as` 복사.
2. `schema.sql` → `grow.sql` → `build-sql.js` 가 만드는 `config.sql` 을 **한 트랜잭션**으로. 하나라도 틀리면 전부 취소된다.
3. 올리기 전후의 사람 수 · 레벨 합 · 골드 합 · 장비 수를 비교한다.
4. 바로 화면을 배포한다. 그 사이 레벨 11 이상인 사람은 새로고침해야 던전 결과가 맞는다.

표와 칸은 더하기만 한다. 지우는 것은 직업 · 등급 범위 제한(더 넓게 다시 만듦)과 새 모양으로 바뀌는 함수뿐이다.

## 5. 되돌리기
- 화면: 이전 Vercel 배포로 돌린다.
- 서버: 이전 커밋의 `schema.sql` 과 `config.sql` 을 다시 올린다. 새 표와 칸은 남아 있어도 된다. **성기사 · 무투가를 고른 사람과 신화(등급 5) 장비가 생긴 뒤에는 옛 화면이 그 값을 모르므로, 되돌리기보다 고쳐서 다시 올린다.**
- 한 사람: `select adventure.restore(user_id, week);`

## 월드 확장 (사냥터 20곳 · 레벨 80)
- 지역 5 × 사냥터 4. 번호 f = zone * 4 + spot, 그림 이름 = `forest1` ~ `temple4`. 이름 · 레벨 · 여는 조건은 `balance.js` 의 `fields`, 땅 모양은 `art/fields.py`(그리는 법은 `field.py`).
- 몬스터 120종: 0~39 원래, 40~79 떠돌이(원래 그림 + 빛깔), 80~99 정예(kind 1, e1~e20), 100~119 희귀(kind 2, r1~r20, 모델은 `art/mobs4.py`). 자동 사냥은 보통 몬스터만 잡는다.
- 희귀 몬스터가 나타나는 때(`rare_at`)와 잡은 수는 서버가 정한다. 표 `explore` 한 줄 = 한 번 열린 사냥터.
- 여는 조건은 서버 `zone_open` · `field_open`, 화면 `zoneWhy` · `fieldWhy` 두 곳에 있다. 같이 고친다. `characters.old_zone` = 확장 전에 이미 들어갈 수 있던 지역(레벨을 다시 묻지 않음).
- 예전 화면과 함께 쓸 수 없게 바꾸면 `balance.js` 의 `version` 을 올린다. 서버가 다른 번호의 화면은 아무것도 바꾸지 않고 새로고침하게 한다.
- 굽기: `blender ... art/fields.py -- <이름>` → `art/pack.py <이름>`. 광산에서 달리는 수레가 있는 맵은 `cart` 그림이 꼭 있어야 한다.

## 레벨 100 확장 (지역 8 · 사냥터 32 · 몬스터 192 · 80층)
- 설계와 분석: `docs/today-adventure-expansion-plan.md` · `docs/today-adventure-expansion-audit.md`.
- 몬스터 번호 120~143 · 144~167 은 새 지역의 보통 몬스터, 168~179 정예, 180~191 희귀, 192~ 보스. 뒤에만 더한다.
- 몬스터 재주(`p`)는 `battle.js` 의 `trick` 과 SQL `replay` 두 곳에 있다. 같이 고치고 `test-server.js` 로 맞춰 본다.
- 특별 탐험은 던전 번호 11(하루) · 12(한 주)로 `battle_logs` 에 남고, 층은 `special_floor` 가 그때 만든다.
- 땅을 새로 구우면 `test-today-adventure-world.js` 로 걸어 들어가 볼 것. 광장 한가운데가 돌이거나 방이 끊겨 있으면 화면에서만 드러난다.
