@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Marco en el Parque - Servidor Local
cd /d "%~dp0"

set "PORT=8080"
set "URL=http://localhost:%PORT%"

echo ==============================================
echo   MARCO EN EL PARQUE - Iniciando juego...
echo ==============================================
echo.

REM --- Detectar Google Chrome (o Edge como alternativa) ---
set "BROWSER="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER (
  for /f "delims=" %%I in ('where chrome.exe 2^>nul') do if not defined BROWSER set "BROWSER=%%I"
)
if not defined BROWSER if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"

REM --- Si el puerto 8080 ya esta escuchando, abrir directamente el navegador ---
netstat -ano 2>nul | findstr /R /C:":%PORT% .*LISTENING" >nul
if %errorlevel%==0 (
  echo El servidor ya estaba activo en %URL%. Abriendo el juego...
  call :OPEN_BROWSER
  exit /b 0
)

REM --- Lanzar Chrome en modo aplicacion 1 segundo despues de arrancar el servidor ---
if defined BROWSER (
  start "" /b cmd /c "timeout /t 1 /nobreak >nul & start "" "%BROWSER%" --app=%URL% --start-maximized"
) else (
  start "" /b cmd /c "timeout /t 1 /nobreak >nul & start "" "%URL%""
)

echo Cuando termines de jugar, cierra esta ventana para detener el servidor.
echo.

REM --- Opcion 1: Python Launcher (py -3) ---
py -3 -c "import http.server" >nul 2>&1
if %errorlevel%==0 (
  echo [Servidor: Python 3] Sirviendo en %URL%
  py -3 -m http.server %PORT% --bind 127.0.0.1
  goto :EOF
)

REM --- Opcion 2: Python en PATH ---
python -c "import http.server" >nul 2>&1
if %errorlevel%==0 (
  echo [Servidor: Python] Sirviendo en %URL%
  python -m http.server %PORT% --bind 127.0.0.1
  goto :EOF
)

REM --- Opcion 3: Node.js integrado (sin dependencias) ---
node -e "require('http')" >nul 2>&1
if %errorlevel%==0 (
  echo [Servidor: Node.js] Sirviendo en %URL%
  node -e "const http=require('http'),fs=require('fs'),path=require('path');const root=process.cwd();const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.json':'application/json'};http.createServer((req,res)=>{const clean=decodeURIComponent((req.url||'/').split('?')[0]);const rel=clean==='/'?'index.html':clean.replace(/^\/+/,'');const file=path.resolve(root,rel);if(!file.startsWith(root)){res.writeHead(403);return res.end('Forbidden');}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});res.end(data);});}).listen(%PORT%,'127.0.0.1');"
  goto :EOF
)

REM --- Opcion 4: Servidor HTTP nativo con PowerShell integrado en Windows ---
echo [Servidor: PowerShell integrado] Sirviendo en %URL%
powershell -NoProfile -ExecutionPolicy Bypass -Command "$root=(Get-Location).Path; $mime=@{'.html'='text/html; charset=utf-8';'.css'='text/css; charset=utf-8';'.js'='application/javascript; charset=utf-8';'.svg'='image/svg+xml';'.jpg'='image/jpeg';'.jpeg'='image/jpeg';'.png'='image/png';'.json'='application/json'}; $l=New-Object System.Net.HttpListener; $l.Prefixes.Add('http://localhost:%PORT%/'); $l.Start(); try { while($l.IsListening){ $ctx=$l.GetContext(); $reqPath=[Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/')); if([string]::IsNullOrWhiteSpace($reqPath)){ $reqPath='index.html' }; $full=[System.IO.Path]::GetFullPath((Join-Path $root $reqPath)); if($full.StartsWith($root,[System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $full -PathType Leaf)){ $ext=[System.IO.Path]::GetExtension($full).ToLowerInvariant(); $bytes=[System.IO.File]::ReadAllBytes($full); $ctx.Response.StatusCode=200; $ctx.Response.ContentType=if($mime.ContainsKey($ext)){$mime[$ext]}else{'application/octet-stream'}; $ctx.Response.Headers.Add('Cache-Control','no-cache'); $ctx.Response.ContentLength64=$bytes.Length; $ctx.Response.OutputStream.Write($bytes,0,$bytes.Length) } else { $ctx.Response.StatusCode=404 }; $ctx.Response.OutputStream.Close() } } finally { $l.Stop(); $l.Close() }"
goto :EOF

:OPEN_BROWSER
if defined BROWSER (
  start "" "%BROWSER%" --app=%URL% --start-maximized
) else (
  start "" "%URL%"
)
exit /b 0
