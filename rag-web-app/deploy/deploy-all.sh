#!/bin/bash

echo "RAG Engine Web Appの全体デプロイを開始します..."

# 実行権限を付与
chmod +x deploy-backend.sh
chmod +x deploy-frontend.sh

# バックエンドをデプロイ
echo "Step 1: バックエンドをデプロイ"
./deploy-backend.sh

if [ $? -ne 0 ]; then
    echo "エラー: バックエンドのデプロイに失敗しました"
    exit 1
fi

echo "バックエンドデプロイ完了。フロントエンドデプロイを開始..."
sleep 10

# フロントエンドをデプロイ
echo "Step 2: フロントエンドをデプロイ"
./deploy-frontend.sh

if [ $? -ne 0 ]; then
    echo "エラー: フロントエンドのデプロイに失敗しました"
    exit 1
fi

echo ""
echo "🎉 RAG Engine Web Appのデプロイが完了しました！"
echo ""
echo "サービスURL:"
echo "バックエンド: $(gcloud run services describe rag-backend --platform managed --region asia-northeast1 --format 'value(status.url)')"
echo "フロントエンド: $(gcloud run services describe rag-frontend --platform managed --region asia-northeast1 --format 'value(status.url)')"