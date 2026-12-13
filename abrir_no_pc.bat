@echo off
rem Abre o Evolui no navegador do PC (servidor local na porta 8770)
cd /d "%~dp0"
start "" http://localhost:8770/
python -m http.server 8770
