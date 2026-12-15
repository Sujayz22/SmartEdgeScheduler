FROM node:22-alpine
WORKDIR /app
COPY placement-prototype/server.js ./server.js
COPY placement-prototype/scoring.js ./scoring.js
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
USER node
CMD ["node", "server.js"]
