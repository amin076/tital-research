FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3-minimal python3 python3-pip ca-certificates libgomp1 && rm -rf /var/lib/apt/lists/*
RUN python3 -m pip install --no-cache-dir --only-binary=:all: --target /opt/inference onnxruntime==1.22.1 tokenizers==0.21.4 numpy==2.2.6
COPY src/director/backtest.py /tmp/inference.py
RUN python3 -I /tmp/inference.py --install && rm /tmp/inference.py
ENV TITAL_LOCAL_GENERATOR=flan-t5-small
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY web/market.json web/
COPY src/core.mjs src/market.mjs src/evidence.mjs src/priority.mjs src/feeds.mjs src/sources.mjs src/
COPY src/director/firestore.mjs src/director/model.mjs src/director/engine.mjs src/director/coverage.mjs src/director/fixture.mjs src/director/agents.mjs src/director/contracts.mjs src/director/topics.mjs src/director/general.mjs src/director/research-store.mjs src/director/store.mjs src/director/sqlite.mjs src/director/cli.mjs src/director/science-cycle.mjs src/director/study.mjs src/director/study-report.mjs src/director/experience.mjs src/director/science-fixture.mjs src/director/parallel-mcp.mjs src/director/mcp.mjs src/director/session.mjs src/director/specialists.mjs src/director/live-check.mjs src/director/web-api.mjs src/director/diagnostics.mjs src/director/probe.mjs src/director/modes.mjs src/director/retrieval.mjs src/director/provenance.mjs src/director/memory.mjs src/director/supervisor.mjs src/director/protocol.mjs src/director/induction.mjs src/director/rivals.mjs src/director/expansion.mjs src/director/mechanisms.mjs src/director/peak-search.mjs src/director/response-change.mjs src/director/response-confidence.mjs src/director/transfer.mjs src/director/quantity.mjs src/director/document.mjs src/director/causal-audit.mjs src/director/research-controls.mjs src/director/backtest.py src/director/
# Normalize only the allowlisted source files, even for a 077 build context.
RUN chmod 0755 /app/web /app /app/src /app/src/director && chmod 0644 /app/package.json /app/package-lock.json /app/web/market.json /app/src/*.mjs /app/src/director/*.mjs /app/src/director/*.py
USER node
RUN echo '["What are the key words in this text? Bridge monitoring uses strain sensors."]' | python3 -I src/director/backtest.py --generate
RUN node --input-type=module -e "if (process.getuid() === 0) throw Error('unexpected root'); await import('./src/director/firestore.mjs'); await import('./src/director/science-cycle.mjs')"
RUN node -e "import('./src/director/modes.mjs').then(m=>m.backtest(Array.from({length:27},(_,i)=>'2024-01-'+String(i+1).padStart(2,'0')+',10').join('\\n')))"
ENTRYPOINT ["node","src/director/firestore.mjs"]
CMD ["tick"]
