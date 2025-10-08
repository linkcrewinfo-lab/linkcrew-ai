#!/bin/bash

PROJECT_ID="orbital-caldron-471512-s6"

echo "RAG Engine Web App セットアップを開始します..."

# 必要なAPIを有効化
echo "必要なGCP APIを有効化中..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  containerregistry.googleapis.com \
  aiplatform.googleapis.com

# IAMロールの設定
echo "IAMロールを設定中..."
gcloud projects add-iam-policy-binding ${PROJECT_ID} \
  --member="serviceAccount:$(gcloud projects describe ${PROJECT_ID} --format='value(projectNumber)')-compute@developer.gserviceaccount.com" \
  --role="roles/aiplatform.user"

echo "セットアップ完了！"
echo "次のコマンドでデプロイできます:"
echo "cd deploy && ./deploy-all.sh"