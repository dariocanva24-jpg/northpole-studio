@echo off
chcp 65001 >nul
setlocal
echo ============================================
echo  Dos Mananas - copiar los 3 audios
echo ============================================
echo.
if not exist "public\audio" mkdir "public\audio"
set FALTAN=0
for %%F in (navidad reyes magia) do (
  if exist "%USERPROFILE%\Downloads\%%F.mp3" (
    copy /Y "%USERPROFILE%\Downloads\%%F.mp3" "public\audio\%%F.mp3" >nul
    echo   [OK]     %%F.mp3
  ) else (
    echo   [FALTA]  %USERPROFILE%\Downloads\%%F.mp3
    set FALTAN=1
  )
)
echo.
echo Archivos que hay ahora en public\audio:
dir /b "public\audio"
echo.
if "%FALTAN%"=="1" (
  echo ATENCION: falta al menos un mp3 en Descargas. Renombralo y volve a correr este archivo.
) else (
  echo LISTO: los 3 audios estan en su lugar.
)
echo.
pause
