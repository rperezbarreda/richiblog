@echo off
rem Doble clic: el menu de siempre, aqui en la ventana.
rem Lo hace el script de Python de la orden de abajo; esto solo lo abre
rem desde la carpeta del blog. (Neocities no lo sube: ver subir-neocities.py.)
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
    py -3 herramientas\menu.py --texto
) else (
    python herramientas\menu.py --texto
)
echo.
pause
