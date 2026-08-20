# node:20 rather than 22 — react-scripts 5.0.1 is the last CRA release and is
# only tested up to Node 20.
FROM node:20-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# CRA inlines every REACT_APP_* variable into the client bundle during the
# build, so these must be provided here, not at container runtime (Coolify:
# mark both as "Build Variables"). Changing either needs a rebuild, not a
# restart.
ARG REACT_APP_API_ENDPOINT
ARG REACT_APP_WORD_API_KEY
ENV REACT_APP_API_ENDPOINT=$REACT_APP_API_ENDPOINT
ENV REACT_APP_WORD_API_KEY=$REACT_APP_WORD_API_KEY
ENV GENERATE_SOURCEMAP=false

RUN npm run build

FROM nginx:alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/build /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
