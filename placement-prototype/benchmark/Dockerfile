FROM node:22-alpine
WORKDIR /app
COPY placement-prototype/benchmark/http-workload-server.js ./http-workload-server.js
ENV PORT=8081
EXPOSE 8081
USER node
CMD ["node", "http-workload-server.js"]
