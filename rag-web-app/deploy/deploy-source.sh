#!/bin/bash

PROJECT_ID="orbital-caldron-471512-s6"
REGION="us-central1"

echo "ソースデプロイ方式でRAG Webアプリをデプロイ中..."

# バックエンドをソースからデプロイ
echo "Step 1: バックエンドをソースからデプロイ"
cd ../backend

gcloud run deploy rag-backend \
  --source . \
  --platform managed \
  --region ${REGION} \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=${PROJECT_ID} \
  --set-env-vars LOCATION=${REGION} \
  --memory 1Gi \
  --cpu 1 \
  --max-instances 10

if [ $? -ne 0 ]; then
    echo "エラー: バックエンドのデプロイに失敗しました"
    exit 1
fi

# バックエンドのURLを取得
BACKEND_URL=$(gcloud run services describe rag-backend --platform managed --region ${REGION} --format 'value(status.url)')
echo "バックエンドURL: $BACKEND_URL"

# フロントエンドをソースからデプロイ
echo "Step 2: フロントエンドをソースからデプロイ"
cd ../frontend

# 環境変数ファイルを作成
echo "REACT_APP_API_URL=$BACKEND_URL" > .env.production

# フロントエンドは静的サイトなので、シンプルなPythonサーバーを作成
cat > server.py << 'EOF'
import http.server
import socketserver
import os

PORT = int(os.environ.get('PORT', 8080))

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_GET(self):
        if self.path == '/':
            self.path = '/index.html'
        return super().do_GET()

with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
    print(f"Server running at port {PORT}")
    httpd.serve_forever()
EOF

cat > Dockerfile << 'EOF'
FROM python:3.11-slim
WORKDIR /app
COPY . .
EXPOSE 8080
CMD ["python", "server.py"]
EOF

gcloud run deploy rag-frontend \
  --source . \
  --platform managed \
  --region ${REGION} \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --max-instances 5

echo ""
echo "🎉 RAG Engine Web Appのデプロイが完了しました！"
echo ""
echo "サービスURL:"
echo "バックエンド: $BACKEND_URL"
echo "フロントエンド: $(gcloud run services describe rag-frontend --platform managed --region ${REGION} --format 'value(status.url)')"