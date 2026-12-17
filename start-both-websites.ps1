# Launches Customer Website (:8787), Founders Admin (:8788), and Live Sync (:8789)
$customerRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$adminRoot = Join-Path (Split-Path -Parent $customerRoot) "maha panchaloha admin"
$liveStore = Join-Path $adminRoot "live-store.json"

function Start-StaticServer([string]$root, [string]$prefix) {
  Start-Job -ScriptBlock {
    param($root, $prefix)
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add($prefix)
    $l.Start()
    $mime = @{'.html'='text/html; charset=utf-8';'.css'='text/css; charset=utf-8';'.js'='application/javascript; charset=utf-8';'.json'='application/json; charset=utf-8';'.jpg'='image/jpeg';'.png'='image/png';'.svg'='image/svg+xml'}
    while ($l.IsListening) {
      $c = $l.GetContext()
      $rel = $c.Request.Url.AbsolutePath.TrimStart('/')
      if ([string]::IsNullOrEmpty($rel)) { $rel = 'index.html' }
      $f = Join-Path $root $rel
      if (Test-Path $f -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($f).ToLower()
        $c.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
        $b = [System.IO.File]::ReadAllBytes($f)
        $c.Response.ContentLength64 = $b.Length
        $c.Response.OutputStream.Write($b, 0, $b.Length)
      } else { $c.Response.StatusCode = 404 }
      $c.Response.OutputStream.Close()
    }
  } -ArgumentList $root, $prefix | Out-Null
}

Start-StaticServer $customerRoot 'http://127.0.0.1:8787/'
Start-StaticServer $adminRoot 'http://127.0.0.1:8788/'

Start-Job -ScriptBlock {
  param($storeFile)
  $l = New-Object System.Net.HttpListener
  $l.Prefixes.Add('http://127.0.0.1:8789/')
  $l.Start()
  while ($l.IsListening) {
    $c = $l.GetContext(); $r = $c.Response
    $r.Headers.Add('Access-Control-Allow-Origin', '*')
    $r.Headers.Add('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS')
    $r.Headers.Add('Access-Control-Allow-Headers', 'Content-Type')
    if ($c.Request.HttpMethod -eq 'OPTIONS') { $r.StatusCode = 204; $r.Close(); continue }
    if ($c.Request.Url.AbsolutePath -eq '/api/store') {
      if ($c.Request.HttpMethod -in @('PUT','POST')) {
        $sr = New-Object System.IO.StreamReader($c.Request.InputStream, [System.Text.Encoding]::UTF8)
        [System.IO.File]::WriteAllText($storeFile, $sr.ReadToEnd(), [System.Text.Encoding]::UTF8)
        $sr.Close()
        $b = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
      } else {
        $j = if (Test-Path $storeFile) { [System.IO.File]::ReadAllText($storeFile, [System.Text.Encoding]::UTF8) } else { '{}' }
        $b = [System.Text.Encoding]::UTF8.GetBytes($j)
      }
      $r.ContentType = 'application/json'; $r.ContentLength64 = $b.Length; $r.OutputStream.Write($b, 0, $b.Length)
    } else { $r.StatusCode = 404 }
    $r.OutputStream.Close()
  }
} -ArgumentList $liveStore | Out-Null

Write-Host "Customer Website: http://127.0.0.1:8787/"
Write-Host "Founders Admin:   http://127.0.0.1:8788/"
Write-Host "Live Sync API:    http://127.0.0.1:8789/api/store"
Write-Host "Press Ctrl+C to stop all servers."
while ($true) { Start-Sleep -Seconds 5 }
