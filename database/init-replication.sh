#!/bin/bash
set -e

# Create replication user
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE ROLE replicator WITH REPLICATION LOGIN PASSWORD 'repl_secret';
EOSQL

# Allow replication connections in pg_hba.conf
echo "host replication replicator 0.0.0.0/0 md5" >> "$PGDATA/pg_hba.conf"

# Configure WAL settings for replication
cat >> "$PGDATA/postgresql.conf" <<EOF
wal_level = replica
max_wal_senders = 5
wal_keep_size = 1024
hot_standby = on
EOF