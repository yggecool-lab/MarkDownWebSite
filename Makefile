SHELL := /bin/bash

.PHONY: install dev build lint typecheck test up down logs seed migrate backup

install:
	pnpm install

dev:
	pnpm dev

build:
	pnpm build

lint:
	pnpm lint

typecheck:
	pnpm typecheck

test:
	pnpm test

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f --tail=200

migrate:
	pnpm db:migrate

seed:
	pnpm db:seed

backup:
	bash infra/scripts/backup-postgres.sh
