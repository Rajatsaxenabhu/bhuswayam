#!/bin/bash

set -e


echo "Running backend setup commands..."
(cd ../database &&
 rm -rf alembic/versions/*.py alembic/versions/__pycache__ &&
 python -m alembic revision --autogenerate -m "new update" &&
 python -m alembic upgrade head)
docker compose exec fast_backend bash -c "
    cd script &&
    bash shapefiles.sh &&
    python geoserver_vector.py
"

echo "Running media tasks..."

cd media
python run_all.py

echo "All tasks completed successfully."