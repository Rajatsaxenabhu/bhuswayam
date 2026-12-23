import multiprocessing
workers = max(2, int(multiprocessing.cpu_count()/4))
bind = "0.0.0.0:7100"
worker_class = "uvicorn.workers.UvicornWorker"
timeout = 120
graceful_timeout = 30
keepalive = 30
max_requests = 1000
max_requests_jitter = 100
loglevel = "info"
accesslog = "-"
errorlog = "-"
