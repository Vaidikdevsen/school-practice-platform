FROM node:22-bookworm-slim AS builder

WORKDIR /app

COPY webapp/package.json webapp/package-lock.json ./webapp/
RUN npm ci --prefix webapp --no-audit --no-fund

COPY webapp ./webapp

ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_REVISION_STORAGE_BUCKET
ARG NEXT_PUBLIC_REVISION_BUCKET
ARG SUPABASE_SERVICE_ROLE_KEY

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_REVISION_STORAGE_BUCKET=$NEXT_PUBLIC_REVISION_STORAGE_BUCKET
ENV NEXT_PUBLIC_REVISION_BUCKET=$NEXT_PUBLIC_REVISION_BUCKET
ENV SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY

RUN npm run build --prefix webapp


FROM node:22-bookworm-slim AS runner

RUN apt-get update \
	&& apt-get install -y --no-install-recommends ca-certificates curl bash \
	&& rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

WORKDIR /app

COPY --from=builder /app/webapp ./webapp
COPY start.sh ./start.sh
RUN chmod +x ./start.sh \
	&& sed -i 's/\r$//' ./start.sh

EXPOSE 3000

CMD ["bash", "/app/start.sh", "--no-build"]
