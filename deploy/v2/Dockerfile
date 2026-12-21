FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3-minimal python3 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY web/market.json web/
COPY src/core.mjs src/market.mjs src/evidence.mjs src/priority.mjs src/feeds.mjs src/sources.mjs src/
COPY src/director/firestore.mjs src/director/model.mjs src/director/engine.mjs src/director/coverage.mjs src/director/fixture.mjs src/director/agents.mjs src/director/contracts.mjs src/director/topics.mjs src/director/general.mjs src/director/research-store.mjs src/director/store.mjs src/director/sqlite.mjs src/director/cli.mjs src/director/science-fixture.mjs src/director/parallel-mcp.mjs src/director/mcp.mjs src/director/session.mjs src/director/specialists.mjs src/director/live-check.mjs src/director/web-api.mjs src/director/diagnostics.mjs src/director/probe.mjs src/director/modes.mjs src/director/backtest.py src/director/
# Normalize only the allowlisted source files, even for a 077 build context.
RUN chmod 0755 /app/web /app /app/src /app/src/director && chmod 0644 /app/package.json /app/package-lock.json /app/web/market.json /app/src/*.mjs /app/src/director/*.mjs /app/src/director/*.py
USER node
RUN node --input-type=module -e "if (process.getuid() === 0) throw Error('unexpected root'); await import('./src/director/firestore.mjs')"
RUN python3 -I -c "import csv, datetime, statistics, hashlib, json" && node -e "import('./src/director/modes.mjs').then(m=>m.backtest(Array.from({length:27},(_,i)=>'2024-01-'+String(i+1).padStart(2,'0')+',10').join('\\n')))"
ENTRYPOINT ["node","src/director/firestore.mjs"]
CMD ["tick"]
