$ErrorActionPreference = 'Stop'
try {
    Add-Type -Path (Join-Path $PSScriptRoot 'windows-window-host.cs')
    while ($null -ne ($line = [Console]::ReadLine())) {
        try {
            $request = $line | ConvertFrom-Json
            switch ($request.operation) {
                'configure' { [AccountWindows]::Configure([int[]]$request.pids); $value = [AccountWindows]::State() }
                'state' { $value = [AccountWindows]::State() }
                'focus' { $value = [AccountWindows]::Focus([int]$request.pid) }
                'attach' { [AccountWindows]::Attach([string]$request.handle); $value = [AccountWindows]::State() }
                'detach' { [AccountWindows]::Detach(); $value = [AccountWindows]::State() }
                'move' { $value = [AccountWindows]::Move([string]$request.handle,[int]$request.x,[int]$request.y) }
                'minimize' { [AccountWindows]::Minimize([string]$request.handle); $value = [AccountWindows]::State() }
                'hide' { [AccountWindows]::Hide([string]$request.handle); $value = [AccountWindows]::State() }
                default { throw 'Unknown window operation.' }
            }
            @{ id=$request.id; ok=$true; value=$value } | ConvertTo-Json -Compress -Depth 8 | ForEach-Object { [Console]::WriteLine($_) }
        } catch { @{ id=$request.id; ok=$false; error=$_.Exception.Message } | ConvertTo-Json -Compress | ForEach-Object { [Console]::WriteLine($_) } }
    }
} finally { if ('AccountWindows' -as [type]) { [AccountWindows]::Detach() } }
