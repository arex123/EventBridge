FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY services ./services

RUN npm install

CMD ["node", "services/api-gateway/index.js"]
