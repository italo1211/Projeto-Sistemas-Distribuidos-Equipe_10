# Usa uma imagem leve do Node.js
FROM node:20-alpine

# Define o diretório base dentro do contêiner
WORKDIR /usr/src/app

# Copia os arquivos de dependências do servidor e instala (aproveitando cache)
COPY server/package*.json ./server/
RUN npm ci --prefix ./server --omit=dev

# Copia o código do backend e do frontend mantendo a estrutura original
COPY server/ ./server/
COPY app/ ./app/

# Muda o diretório de execução para dentro de server/
WORKDIR /usr/src/app/server

# Documenta a porta usada pelo server.js (8080)
EXPOSE 8080

# Inicia o servidor
CMD ["node", "server.js"]