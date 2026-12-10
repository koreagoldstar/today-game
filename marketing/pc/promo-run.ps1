# 홍보 제작 · 게시를 이 PC 에서 (2026-12-07 관리자: 영상 · 이미지는 이 PC 에 두고 여기서 인스타로 올림 — Blob · Actions 대신)
#   promo-run.ps1 -Cmd publish   10분마다: 텔레그램 승인 처리 → 시각 된 것 게시 → 지표
#   promo-run.ps1 -Cmd produce   매일 08:07 · 로그온 때: 그날 스토리 · 피드 + 내일 피드 미리 제작(이미 만들었으면 건너뜀) → 텔레그램 승인 요청
# 녹화 전용 사본(.stock-recorder)에서만. produce 때만 origin/master 로 맞춘다 (10분마다 맞추면 도는 중인 제작 파일을 바꿀 수 있음).
# 파일: marketing/out (git 제외 — 맞춰도 지워지지 않음). 기록: marketing/out/promo-produce-log.txt · promo-publish-log.txt (제작 · 게시가 동시에 돌면 한 파일을 서로 잠가 제작이 기록 없이 실패했다 — 2026-12-08 · 10)
param([ValidateSet("publish", "produce")][string]$Cmd = "publish")
$ErrorActionPreference = "Stop"
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
$mk = Join-Path $root "marketing"
$log = Join-Path $mk "out\promo-$Cmd-log.txt"
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null
function Log([string]$m) { Add-Content -Encoding UTF8 -Path $log -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') [$Cmd] $m" }

if (-not (Test-Path (Join-Path $root ".stock-recorder"))) { Log "녹화 전용 사본이 아니라 멈춤: $root"; exit 1 }
try {
  if ($Cmd -eq "produce") {
    & git -C $root fetch -q origin master
    if ($LASTEXITCODE -ne 0) { throw "git fetch 실패 (인터넷 연결 확인)" }
    & git -C $root checkout -q --detach --force origin/master
    if ($LASTEXITCODE -ne 0) { throw "git checkout 실패" }
    Log "master $(& git -C $root rev-parse --short HEAD)"
    $lock = Join-Path $mk "package-lock.json"
    $stamp = Join-Path $mk "out\.lock-hash"
    $hash = (Get-FileHash $lock).Hash
    $have = if (Test-Path $stamp) { (Get-Content $stamp -Raw).Trim() } else { "" }
    if (-not (Test-Path (Join-Path $mk "node_modules")) -or $have -ne $hash) {
      Log "npm ci"
      $env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = "1"
      & cmd /c "cd /d `"$mk`" && npm ci --no-audit --no-fund >> `"$log`" 2>&1"
      if ($LASTEXITCODE -ne 0) { throw "npm ci 실패" }
      Set-Content -Path $stamp -Value $hash
    }
  }
  $env:MKT_MEDIA = "local"
  $env:MKT_RENDER = "gpu"
  $extra = if ($Cmd -eq "produce") { "--ahead" } else { "" } # 켜져 있을 때 내일 피드도 미리
  & cmd /c "cd /d `"$mk`" && node run.js $Cmd $extra >> `"$log`" 2>&1"
  $code = $LASTEXITCODE
  Log "끝 (코드 $code)"
  exit $code
} catch {
  Log "실패: $($_.Exception.Message)"
  exit 1
}
