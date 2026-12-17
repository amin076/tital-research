FROM node:24-bookworm-slim
WORKDIR /app
COPY src ./src
USER node
ENTRYPOINT ["node","src/director/cloud.mjs"]
CMD ["tick"]
