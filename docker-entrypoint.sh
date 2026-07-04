#!/bin/sh
set -e

mkdir -p /app/data

echo "Applying database schema..."
npx prisma db push --skip-generate

echo "Starting Miras..."
exec npm start
