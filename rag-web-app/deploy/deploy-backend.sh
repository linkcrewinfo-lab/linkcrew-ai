#!/bin/bash

PROJECT_ID="orbital-caldron-471512-s6"
APP_REGION="asia-northeast1"  # 東京リージョン
RAG_REGION="us-east4"         # RAGコーパスのリージョン
SERVICE_NAME="rag-backend"

echo "バックエンドをCloud Run（東京リージョン）にデプロイ中..."

cd ../backend

gcloud builds submit --tag asia-northeast1-docker.pkg.dev/${PROJECT_ID}/rag-app/${SERVICE_NAME}

gcloud run deploy ${SERVICE_NAME} \
  --image asia-northeast1-docker.pkg.dev/${PROJECT_ID}/rag-app/${SERVICE_NAME} \
  --platform managed \
  --region ${APP_REGION} \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=${PROJECT_ID} \
  --set-env-vars APP_LOCATION=${APP_REGION} \
  --set-env-vars RAG_LOCATION=${RAG_REGION} \
  --memory 512Mi \
  --cpu 1 \
  --max-instances 10 \
  --timeout 120

echo "バックエンドデプロイ完了！"
echo "URL: $(gcloud run services describe ${SERVICE_NAME} --platform managed --region ${APP_REGION} --format 'value(status.url)')"