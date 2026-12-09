FROM node:22-alpine

# Time-zone data, so TZ=Europe/Tirane gives the right "today".
RUN apk add --no-cache tzdata

WORKDIR /app

# Dev dependencies are installed too: the tests run inside this container.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 3000
CMD ["npm", "start"]
