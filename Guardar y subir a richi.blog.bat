@echo off
rem Doble clic: guardar lo cambiado en GitHub y subirlo a richi.blog.
rem Lo hace herramientas\1-publicar\guardar-y-subir.py; esto solo lo abre
rem desde la carpeta del blog. (Neocities no lo sube: ver subir-neocities.py.)
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
    py -3 herramientas\1-publicar\guardar-y-subir.py
) else (
    python herramientas\1-publicar\guardar-y-subir.py
)
echo.
pause
