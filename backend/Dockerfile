FROM python:3.13-slim

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/home/app


RUN apt-get update && apt-get install -y \
    postgresql-client\
    libpq-dev \
    binutils \
    gcc \
    build-essential \
    curl \
    wget \
    && rm -rf /var/lib/apt/lists/*


RUN groupadd -r appuser && useradd -r -g appuser -u 1000 -m -d /home/appuser appuser

WORKDIR /home/app


RUN python -m pip install --upgrade pip setuptools wheel


COPY requirements.txt .


RUN pip install --no-cache-dir -r requirements.txt

RUN chown -R appuser:appuser /home/app

USER appuser

EXPOSE 7100