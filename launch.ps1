param(
    [ValidateSet('Launch','Inspect')][string]$Operation = 'Launch',
    [ValidateSet('work','personal')][string]$Profile = 'work'
)
$ErrorActionPreference = 'Stop'
$base = Join-Path $env:LOCALAPPDATA 'CodexAccountManager\personal'
$homePath = Join-Path $base 'codex-home'
$dataPath = Join-Path $base 'user-data'
function Find-Profiles {
    $states = @{ work = @{running=$false}; personal = @{running=$false} }
    $processes = @(Get-CimInstance Win32_Process -Filter "Name = 'ChatGPT.exe' OR Name = 'Codex.exe'")
    foreach ($proc in $processes) {
        $cmd = $proc.CommandLine
        if (-not $cmd -or $cmd -match ' --type=' -or $proc.ExecutablePath -ne $script:exe) { continue }
        $id = $null
        $match = [regex]::Match($cmd, '--user-data-dir=(?:"([^\"]+)"|([^\"]+?))(?=\s--|"|$)')
        if ($match.Success) {
            $dir = $match.Groups[1].Value
            if (-not $dir) { $dir = $match.Groups[2].Value.Trim() }
            if ($dir -eq $dataPath) { $id = 'personal' }
        } else { $id = 'work' }
        if ($id) {
            $visibleWindow = (Get-Process -Id $proc.ProcessId -ErrorAction SilentlyContinue).MainWindowHandle -ne 0
            $states[$id] = @{ running=$true; pid=[int]$proc.ProcessId; windowOpen=[bool]$visibleWindow }
        }
    }
    return $states
}
try {
    $pkg = Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
    if (-not $pkg) {
        if ($Operation -eq 'Inspect') { @{ installed=$false; version=$null; profiles=@{work=@{running=$false};personal=@{running=$false}} } | ConvertTo-Json -Compress -Depth 5; exit 0 }
        throw 'CAM_ERROR:notInstalled'
    }
    $manifest = Get-AppxPackageManifest -Package $pkg.PackageFullName
    $app = @($manifest.Package.Applications.Application | Where-Object {
        # Hidden helpers such as Skydive share the desktop executable.
        $_.VisualElements.AppListEntry -ne 'none' -and $_.Executable -match '(^|[\\/])(ChatGPT|Codex)\.exe$'
    })
    if ($app.Count -ne 1) { throw 'CAM_ERROR:invalidManifest' }
    $script:exe = Join-Path $pkg.InstallLocation $app[0].Executable
    $states = Find-Profiles
    if ($Operation -eq 'Inspect') {
        @{installed=$true; version=$pkg.Version.ToString(); appPath=$exe; profiles=$states} | ConvertTo-Json -Compress -Depth 5
        exit 0
    }
    # Always ask the application to activate itself, including an existing
    # profile. Its second-instance handler restores renderer and input state.
    if ($Profile -eq 'work') {
        Start-Process explorer.exe -ArgumentList ('shell:AppsFolder\' + $pkg.PackageFamilyName + '!' + $app[0].Id)
    } else {
        New-Item -ItemType Directory -Force -Path $homePath,$dataPath | Out-Null
        $quote = { param($s) "'" + $s.Replace("'","''") + "'" }
        # All overrides are confined to this child, never the user environment.
        $inner = '$ErrorActionPreference = "Stop"; Get-ChildItem Env: | Where-Object { $_.Name -match "^(CODEX_|OPENAI_|ELECTRON_|CHATGPT_|NODE_OPTIONS$|NODE_EXTRA_CA_CERTS$)" } | ForEach-Object { Remove-Item -LiteralPath ("Env:" + $_.Name) }; '
        $inner += '$env:CODEX_HOME = ' + (& $quote $homePath) + '; '
        $inner += '$env:CODEX_SQLITE_HOME = ' + (& $quote (Join-Path $homePath 'sqlite')) + '; '
        $inner += '$env:CODEX_ELECTRON_USER_DATA_PATH = ' + (& $quote $dataPath) + '; '
        $inner += '& ' + (& $quote $exe) + ' ' + (& $quote ('--user-data-dir=' + $dataPath))
        $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($inner))
        Invoke-CommandInDesktopPackage -PackageFamilyName $pkg.PackageFamilyName -AppId $app[0].Id -Command "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -Args "-NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand $encoded" -PreventBreakaway | Out-Null
    }
    for ($attempt = 0; $attempt -lt 35; $attempt++) {
        Start-Sleep -Milliseconds 500
        $states = Find-Profiles
        if ($states[$Profile].running) {
            @{running=$true;pid=$states[$Profile].pid;focused=$false} | ConvertTo-Json -Compress
            exit 0
        }
    }
    throw 'CAM_ERROR:launchTimeout'
} catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }
