#!/bin/bash

set -e


echo "Running backend setup commands..."
(cd ../database &&
 rm -rf alembic/versions/*.py alembic/versions/__pycache__ &&
 python -m alembic revision --autogenerate -m "new update" &&
 python -m alembic upgrade head)
echo "All tasks completed successfully."