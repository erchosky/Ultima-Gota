#!/bin/zsh
cd "${0:A:h}" || exit 1
if ! command -v node >/dev/null 2>&1 && [ -s "$HOME/.nvm/nvm.sh" ]; then
  source "$HOME/.nvm/nvm.sh" --no-use
  nvm use 24 || exit 1
fi
if ! command -v node >/dev/null 2>&1; then
  print 'Instala Node.js 24 LTS o posterior y vuelve a abrir este archivo.'
  read -k 1
  exit 1
fi
npm run jugar
read -k 1 '?Pulsa una tecla para cerrar esta ventana.'
