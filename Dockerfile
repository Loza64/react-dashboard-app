FROM node:26-alpine AS build
WORKDIR /app

RUN npm install -g pnpm@10

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml checkHusky.js ./
RUN pnpm install --frozen-lockfile

COPY . .

ARG VITE_API_SERVICE
ARG VITE_SECRET_KEY
ENV VITE_API_SERVICE=$VITE_API_SERVICE
ENV VITE_SECRET_KEY=$VITE_SECRET_KEY

RUN pnpm exec vite build

FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
