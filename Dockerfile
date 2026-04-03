FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN CI=true npm install

COPY . .
RUN npm run build

FROM node:22-alpine AS runner

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY --from=builder /app/build ./build
COPY .env .env

EXPOSE 3000

CMD ["npm", "start"]