#!/bin/bash

# atualiza o npm
npm install -g npm@latest

# instala as dependencias do projeto
npm install

# inicia mantém o container em ativo
tail -f /dev/null