FROM node:24-bookworm-slim
WORKDIR /app
COPY src/core.mjs src/
COPY src/director/firestore.mjs src/director/model.mjs src/director/engine.mjs src/director/coverage.mjs src/director/fixture.mjs src/director/
USER node
ENTRYPOINT ["node","src/director/firestore.mjs"]
CMD ["tick"]
