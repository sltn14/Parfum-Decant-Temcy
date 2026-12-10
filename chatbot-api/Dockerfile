FROM python:3.11-slim

WORKDIR /code

COPY requirements.txt .
# Cache pip disimpan di cache build Docker: kalau unduhan putus di tengah (jaringan lambat),
# build berikutnya melanjutkan dari wheel yang sudah selesai, bukan mengulang dari nol.
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --default-timeout=120 --retries=10 -r requirements.txt

COPY app ./app
COPY data ./data

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]