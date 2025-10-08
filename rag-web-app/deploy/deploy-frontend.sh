#!/bin/bash

PROJECT_ID="orbital-caldron-471512-s6"
REGION="asia-northeast1"  # 東京リージョン
SERVICE_NAME="rag-frontend"
BACKEND_SERVICE_NAME="rag-backend"

echo "フロントエンドをCloud Run（東京リージョン）にデプロイ中..."

# バックエンドのURLを取得
BACKEND_URL=$(gcloud run services describe ${BACKEND_SERVICE_NAME} --platform managed --region ${REGION} --format 'value(status.url)')

if [ -z "$BACKEND_URL" ]; then
    echo "エラー: バックエンドサービスが見つかりません。先にバックエンドをデプロイしてください。"
    exit 1
fi

echo "バックエンドURL: $BACKEND_URL"

cd ../frontend

# 環境変数ファイルを作成
echo "REACT_APP_API_URL=$BACKEND_URL" > .env.production

gcloud builds submit --tag asia-northeast1-docker.pkg.dev/${PROJECT_ID}/rag-app/${SERVICE_NAME}

gcloud run deploy ${SERVICE_NAME} \
  --image asia-northeast1-docker.pkg.dev/${PROJECT_ID}/rag-app/${SERVICE_NAME} \
  --platform managed \
  --region ${REGION} \
  --allow-unauthenticated \
  --port 80 \
  --memory 256Mi \
  --cpu 1 \
  --max-instances 5

echo "フロントエンドデプロイ完了！"
echo "URL: $(gcloud run services describe ${SERVICE_NAME} --platform managed --region ${REGION} --format 'value(status.url)')"