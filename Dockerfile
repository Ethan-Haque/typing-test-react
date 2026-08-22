FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Vite inlines every VITE_* variable into the client bundle during the build,
# so these must be provided here, not at container runtime (Coolify: mark both
# as "Build Variables"). Changing either needs a rebuild, not a restart.
ARG VITE_API_ENDPOINT
ARG VITE_WORD_API_KEY
ENV VITE_API_ENDPOINT=$VITE_API_ENDPOINT
ENV VITE_WORD_API_KEY=$VITE_WORD_API_KEY

RUN npm run build

FROM nginx:alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
