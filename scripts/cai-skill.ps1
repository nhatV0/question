# Chep 13 skill da chon tu E:\global-skills vao du an. Chay mot lan trong PowerShell.
param([string]$src = "E:\global-skills", [string]$dst = "E:\Project\question\.claude\skills")
$skills = @(
  "find-skills",
  "edu-game-1-learning-design", "edu-game-2-content-bank", "edu-game-3-build", "edu-game-4-classroom-pilot",
  "webgame-director", "webgame-engine-core", "webgame-code-art", "webgame-audio-synth", "webgame-juice-vfx", "webgame-qa-release",
  "cloudflare-workers-d1-r2", "websockets-realtime"
)
New-Item -ItemType Directory -Force -Path $dst | Out-Null
foreach ($s in $skills) {
  if (Test-Path "$src\$s") { robocopy "$src\$s" "$dst\$s" /E /NFL /NDL /NJH /NJS | Out-Null; "Da cai: $s" }
  else { "KHONG THAY: $s" }
}
