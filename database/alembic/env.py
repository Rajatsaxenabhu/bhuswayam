from logging.config import fileConfig
import sys
import os

# Add project root to sys.path so `database` package is importable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from sqlalchemy import engine_from_config
from sqlalchemy import pool
from database.models.base import Base
from database.config.session import DB_URL
from database.models import *
from alembic import context

config = context.config

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# add your model's MetaData object here
# for 'autogenerate' support
# from myapp import mymodel
# target_metadata = mymodel.Base.metadata
target_metadata = Base.metadata

# other values from the config, defined by the needs of env.py,
# can be acquired:
# my_important_option = config.get_main_option("my_important_option")
# ... etc.


def run_migrations_offline() -> None:
    
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=DB_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


_POSTGIS_TABLES = frozenset({
    'spatial_ref_sys', 'topology', 'layer',
    'geocode_settings', 'geocode_settings_default', 'pagc_lex', 'pagc_rules', 'pagc_gaz',
    'loader_variables', 'loader_platform', 'loader_lookuptables',
    'street_type_lookup', 'direction_lookup', 'secondary_unit_lookup',
    'state_lookup', 'county_lookup', 'countysub_lookup', 'place_lookup',
    'zip_state', 'zip_state_loc', 'zip_lookup', 'zip_lookup_base', 'zip_lookup_all',
    'addr', 'addrfeat', 'bg', 'county', 'cousub', 'edges', 'faces', 'featnames',
    'place', 'state', 'tabblock', 'tabblock20', 'tract', 'zcta5',
})

_EXCLUDED_SCHEMAS = frozenset({'tiger', 'tiger_data', 'topology'})

def include_object(object, name, type_, reflected, compare_to):
    if type_ == "table":
        if getattr(object, 'schema', None) in _EXCLUDED_SCHEMAS:
            return False
        if name in _POSTGIS_TABLES:
            return False
    return True
def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    In this scenario we need to create an Engine
    and associate a connection with the context.

    """
    configuration = config.get_section(config.config_ini_section)
    configuration["sqlalchemy.url"] = DB_URL
    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata, include_object=include_object, 
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
