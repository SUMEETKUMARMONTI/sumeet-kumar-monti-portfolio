#!/bin/sh
set -eu
umask 077
test ! -e .env || { echo '.env already exists'; exit 1; }
sed -e "s/^DB_PASSWORD=$/DB_PASSWORD=$(openssl rand -hex 24)/" -e "s/^JWT_SECRET=$/JWT_SECRET=$(openssl rand -hex 48)/" -e "s/^DEMO_PASSWORD=$/DEMO_PASSWORD=$(openssl rand -hex 10)/" -e "s/^ADMIN_PASSWORD=$/ADMIN_PASSWORD=$(openssl rand -hex 14)/" .env.example >.env
