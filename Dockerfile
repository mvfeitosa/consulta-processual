# Build context deve ser a raiz do projeto (judicial-app/), não a pasta backend/,
# pois a imagem precisa do backend E do frontend (servidos juntos pelo Express).

FROM node:20-alpine

WORKDIR /app

# Copia só os manifestos primeiro pra aproveitar cache de camada do Docker
COPY backend/package*.json ./backend/
RUN cd backend && npm install --omit=dev

# Copia o código
COPY backend ./backend
COPY frontend ./frontend

WORKDIR /app/backend

ENV PORT=3001
EXPOSE 3001

CMD ["node", "server.js"]