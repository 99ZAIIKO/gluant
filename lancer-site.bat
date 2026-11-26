@echo off
title Lancer le site
REM =============================================================
REM  LANCER-SITE.BAT
REM  A placer dans le dossier du site (a cote de index.html).
REM  Double-clic : lance le serveur local puis ouvre le site
REM  dans le navigateur. Pour arreter le serveur, ferme la
REM  fenetre noire "Serveur du site".
REM =============================================================

REM Se placer dans le dossier ou se trouve ce fichier
cd /d "%~dp0"

REM Trouver Python ("python" ou, a defaut, le lanceur "py")
set "PY=python"
where python >nul 2>nul || set "PY=py"
where %PY% >nul 2>nul || (
    echo Python est introuvable. Installe-le depuis python.org
    echo en cochant "Add Python to PATH" pendant l'installation.
    pause
    exit /b
)

REM Ouvrir une invite de commande qui lance le serveur
start "Serveur du site" /d "%~dp0" cmd /k %PY% -m http.server 8000

REM Laisser 2 secondes au serveur pour demarrer
timeout /t 2 /nobreak >nul

REM Ouvrir le site dans le navigateur par defaut
start "" http://localhost:8000/
