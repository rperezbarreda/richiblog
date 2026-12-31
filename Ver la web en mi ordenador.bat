@echo off
rem Doble clic: la web tal cual, servida en este ordenador
rem (http://localhost:8000). Se cierra cerrando esta ventana o con Ctrl+C.
chcp 65001 >nul
cd /d "%~dp0"
start "" http://localhost:8000/
where py >nul 2>nul
if %errorlevel%==0 (
    py -3 -m http.server 8000 --bind 127.0.0.1
) else (
    python -m http.server 8000 --bind 127.0.0.1
)
pause
