# The finished site, served the way a real host would serve it.
FROM node:24-alpine AS build
WORKDIR /site
COPY package*.json ./
RUN npm ci --ignore-scripts
COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_KEY
RUN npm run build

FROM nginx:alpine
COPY --from=build /site/dist /usr/share/nginx/html
EXPOSE 80
