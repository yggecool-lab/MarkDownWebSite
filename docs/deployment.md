# Deployment

## Local Docker

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec api npx prisma db push
docker compose exec api npx prisma db seed
```

## HA Demo

```bash
docker compose -f docker-compose.yml -f docker-compose.ha.yml up -d --scale api=2
```

Nginx upstream 指向 Compose 服务名 `api`，Docker DNS 会在多个 API 容器之间解析。

## Backup

PostgreSQL：

```bash
make backup
```

MinIO：本地数据位于 Docker volume `minio_data`。生产建议使用对象存储生命周期、版本化和跨区域复制。

## Production Notes

- 替换所有 JWT secret。
- 使用 HTTPS 和安全 Cookie。
- CORS 设置为明确域名。
- Redis/PostgreSQL/对象存储使用托管高可用服务。
- 接入集中日志、APM 和错误追踪。
