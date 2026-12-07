# 이 PC 작업 스케줄러에 홍보 제작 · 게시를 등록한다 (녹화 전용 사본에서 실행):
#   powershell -ExecutionPolicy Bypass -File D:\프로젝트\todaygame-stock\marketing\pc\install-promo-task.ps1
#   TodayGame-Promo-Publish  10분마다 (게시 시각에 PC 가 꺼져 있으면 켜진 뒤 첫 실행 때 게시)
#   TodayGame-Promo-Produce  매일 08:07 + 로그온 3분 뒤 (그날 이미 만들었으면 건너뜀)
#   예전 녹화 재고 작업(TodayGame-Promo-Clips)은 지운다 — 이제 제작할 때 이 PC 가 바로 녹화한다.
#   marketing\.env.local 에 CHANNEL_MODE_INSTAGRAM=live 가 있어야 실제 게시.
#   지우기: Unregister-ScheduledTask -TaskName "TodayGame-Promo-*" -Confirm:$false
param([string]$RepoPath = (Resolve-Path "$PSScriptRoot\..\..").Path)
$runner = Join-Path $RepoPath "marketing\pc\promo-run.ps1"
if (-not (Test-Path (Join-Path $RepoPath ".stock-recorder"))) { throw "녹화 전용 사본이 아닙니다 (.stock-recorder 없음): $RepoPath" }
if (-not (Test-Path (Join-Path $RepoPath "marketing\.env.local"))) { throw "marketing\.env.local 이 없습니다." }
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 2) -MultipleInstances IgnoreNew
function Act([string]$c) { New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$runner`" -Cmd $c" -WorkingDirectory $RepoPath }

$every = New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Minutes 10)
Register-ScheduledTask -TaskName "TodayGame-Promo-Publish" -Action (Act "publish") -Trigger $every -Settings $settings -Description "오늘의 게임 홍보: 텔레그램 승인 처리 · 인스타 게시 (이 PC 파일)" -Force | Out-Null

$daily = New-ScheduledTaskTrigger -Daily -At "08:07"
$logon = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$logon.Delay = "PT3M"
Register-ScheduledTask -TaskName "TodayGame-Promo-Produce" -Action (Act "produce") -Trigger @($daily, $logon) -Settings $settings -Description "오늘의 게임 홍보: 그날 스토리 · 피드 제작 → 텔레그램 승인 요청 (이 PC 에서 녹화)" -Force | Out-Null

if (Get-ScheduledTask -TaskName "TodayGame-Promo-Clips" -ErrorAction SilentlyContinue) { Unregister-ScheduledTask -TaskName "TodayGame-Promo-Clips" -Confirm:$false }
Write-Output "등록됨: TodayGame-Promo-Publish · TodayGame-Promo-Produce ($RepoPath)"
