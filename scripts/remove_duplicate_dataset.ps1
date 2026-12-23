$base  = Join-Path $PSScriptRoot "..\dataset\institutions"
$outer = (Resolve-Path $base).Path
$dup   = (Resolve-Path (Join-Path $base "institutions")).Path
$bad = 0

Get-ChildItem $dup -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring($dup.Length + 1)
    $o = Join-Path $outer $rel
    if (-not (Test-Path $o) -or (Get-Item $o).Length -ne $_.Length) {
        Write-Host "MISMATCH: $rel"
        $bad++
    }
}

if ($bad -eq 0) {
    Remove-Item $dup -Recurse -Force
    Write-Host "OK: duplicate folder removed"
} else {
    Write-Host "$bad mismatches found - NOTHING deleted"
}
