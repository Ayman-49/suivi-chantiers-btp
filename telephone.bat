@echo off
title Suivi des chantiers BTP - telephone
cd /d "%~dp0mobile"

rem On prend l'adresse de la carte reseau reellement connectee (pas VirtualBox, VMware ou WSL)
set "IP="
for /f "usebackq delims=" %%i in (`powershell -NoProfile -Command "(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1).IPv4Address.IPAddress"`) do set "IP=%%i"
if not defined IP goto sans_reseau
set "REACT_NATIVE_PACKAGER_HOSTNAME=%IP%"

echo.
echo Adresse du PC : %IP%
echo Test a faire dans le navigateur du TELEPHONE (meme Wi-Fi) :
echo    http://%IP%/suivi-chantiers-btp/api/index.php
echo Il doit afficher "statut":"ok". Scannez ensuite le QR code.
echo.
call npm install
if errorlevel 1 goto npm_ko
call npx expo start --clear
goto fin

:sans_reseau
echo ERREUR : ce PC n'est connecte a aucun reseau. Connectez-le au meme Wi-Fi que le telephone.

goto fin

:npm_ko
echo ERREUR : npm install a echoue. Verifiez la connexion et l'espace libre sur le disque.

:fin
pause
