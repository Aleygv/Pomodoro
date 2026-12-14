# Passes the Elden Ring quiz on the connected device.
# ASCII-only on purpose: Windows PowerShell 5 misreads UTF-8 literals and then
# fails to parse the whole script. Buttons are found by position, not by label.
$ErrorActionPreference = 'Continue'
$env:Path = "$env:LOCALAPPDATA\Android\Sdk\platform-tools;" + $env:Path

$answers = @(1, 2, 1, 1, 0, 1, 2, 1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 0)
$tmp = "C:\Users\aleyg\AppData\Local\Temp\quizdump.xml"

function Get-State {
  adb shell uiautomator dump /sdcard/q.xml 2>&1 | Out-Null
  adb pull /sdcard/q.xml $tmp 2>&1 | Out-Null
  $raw = Get-Content $tmp -Raw -Encoding UTF8
  $radios = @()
  $buttons = @()
  foreach ($m in [regex]::Matches($raw, '<node[^>]*>')) {
    $v = $m.Value
    $b = [regex]::Match($v, 'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"')
    if (-not $b.Success) { continue }
    $cy = ([int]$b.Groups[2].Value + [int]$b.Groups[4].Value) / 2
    $cx = ([int]$b.Groups[1].Value + [int]$b.Groups[3].Value) / 2
    $node = [pscustomobject]@{ x = $cx; y = $cy }
    if ($v -match 'android.widget.RadioButton') { $radios += $node }
    elseif ($v -match 'android.widget.Button') { $buttons += $node }
  }
  return [pscustomobject]@{ radios = $radios; buttons = $buttons }
}

for ($i = 0; $i -lt $answers.Count; $i++) {
  $state = Get-State
  if ($state.radios.Count -eq 0) { throw "no options on question $($i + 1)" }

  $target = $state.radios[$answers[$i]]
  adb shell input tap ([int]$target.x) ([int]$target.y) | Out-Null
  Start-Sleep -Milliseconds 350

  $state = Get-State
  # The action button is the lowest one on screen.
  $next = $state.buttons | Sort-Object y | Select-Object -Last 1
  adb shell input tap ([int]$next.x) ([int]$next.y) | Out-Null
  Start-Sleep -Milliseconds 600
  Write-Output ("answered {0}/{1}" -f ($i + 1), $answers.Count)
}

Start-Sleep -Seconds 2
Write-Output "done"
