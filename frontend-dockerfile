FROM python:3.11-slim

WORKDIR /app

COPY simple-frontend.html /home/linkcrew_info/simple-frontend.html
COPY frontend-server.py /app/frontend-server.py

EXPOSE 8080

CMD ["python", "frontend-server.py"]