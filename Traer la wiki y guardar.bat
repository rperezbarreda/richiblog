@echo off
rem Doble clic: traer la wiki y la pantalla de master, y guardarlo en GitHub.
rem Lo hace el script de Python de la orden de abajo; esto solo lo abre
rem desde la carpeta del blog. (Neocities no lo sube: ver subir-neocities.py.)
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
    py -3 herramientas\1-publicar\traer-y-guardar.py
) else (
    python herramientas\1-publicar\traer-y-guardar.py
)
echo.
pause
