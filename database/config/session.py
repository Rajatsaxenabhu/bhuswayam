import os
from sqlalchemy import URL
from decouple import Config, RepositoryEnv

_env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".db.env")
config = Config(RepositoryEnv(_env_path))

def get_db_url(drivername, username, password, host, database, port) -> str:
    return URL.create(
        drivername=drivername,
        username=username,
        password=password,
        host=host,
        database=database,
        port=port,
    )

DB_URL = get_db_url(
    drivername="postgresql+psycopg2",
    username=config("POSTGRES_USER"),
    password=config("POSTGRES_PASSWORD"),
    host=config("POSTGRES_HOST"),
    database=config("POSTGRES_DB"),
    port=config("POSTGRES_PORT"),
)
