@echo off
echo Construyendo el widget...
cd C:\Users\Abreg\pokemon-roulette
call npm run build
echo Iniciando servidores...
start cmd /k "cd C:\Users\Abreg\pokemon-roulette && node server.cjs"
start cmd /k "cd C:\Users\Abreg\pokemon-roulette && npx serve dist -l 3001"
echo Listo!