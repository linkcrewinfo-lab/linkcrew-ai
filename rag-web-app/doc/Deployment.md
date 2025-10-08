# デプロイメントガイド

## 概要

このドキュメントでは、RAG Engine Web InterfaceをGoogle Cloud Platform（GCP）にデプロイする手順を説明します。

## 前提条件

### 必要なツール
- **gcloud CLI**: バージョン 400.0.0以降
- **Docker**: ローカルテストする場合
- **Git**: ソースコード管理

### GCPの設定
- **GCPアカウント**: 有効なGoogleアカウント
- **プロジェクト**: `orbital-caldron-471512-s6`
- **権限**: 以下のロールが必要
  - `roles/run.admin` (Cloud Run管理者)
  - `roles/cloudbuild.builds.editor` (Cloud Build編集者)
  - `roles/iam.serviceAccountUser` (サービスアカウントユーザー)
  - `roles/aiplatform.user` (Vertex AI ユーザー)

### 事前準備
```bash
# gcloud CLIのインストール確認
gcloud --version

# GCPプロジェクトの設定
gcloud config set project orbital-caldron-471512-s6

# 認証
gcloud auth login
gcloud auth application-default login

# リージョン設定
gcloud config set run/region asia-northeast1
```

---

## 初期セットアップ

初回デプロイ時のみ実行が必要です。

### 1. セットアップスクリプトの実行

```bash
cd rag-web-app/deploy
./setup.sh
```

このスクリプトは以下を実行します：

#### 必要なAPIの有効化
```bash
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  containerregistry.googleapis.com \
  aiplatform.googleapis.com
```

有効化されるAPI:
- **Cloud Run API**: コンテナのデプロイと実行
- **Cloud Build API**: Dockerイメージのビルド
- **Container Registry API**: コンテナイメージの保存
- **Vertex AI API**: AI/MLサービスの利用

#### IAMロールの設定
```bash
gcloud projects add-iam-policy-binding ${PROJECT_ID} \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/aiplatform.user"
```

これにより、Compute Engine デフォルトサービスアカウントがVertex AIを利用できるようになります。

### 2. Artifact Registryの作成（必要な場合）

```bash
gcloud artifacts repositories create rag-app \
  --repository-format=docker \
  --location=asia-northeast1 \
  --description="RAG Web App container images"

# Docker認証の設定
gcloud auth configure-docker asia-northeast1-docker.pkg.dev
```

---

## デプロイ方法

### オプション1: 全体デプロイ（推奨）

バックエンドとフロントエンドを一括でデプロイします。

```bash
cd rag-web-app/deploy
./deploy-all.sh
```

**処理フロー**:
```
1. deploy-backend.sh を実行
   ├─ バックエンドDockerイメージのビルド
   ├─ Artifact Registryへのプッシュ
   └─ Cloud Runへのデプロイ

2. 10秒待機（バックエンドの起動確認）

3. deploy-frontend.sh を実行
   ├─ バックエンドURLの取得
   ├─ .env.productionの生成
   ├─ フロントエンドDockerイメージのビルド
   ├─ Artifact Registryへのプッシュ
   └─ Cloud Runへのデプロイ

4. デプロイ完了
   └─ 各サービスのURLを表示
```

**所要時間**: 約10-15分

**成功時の出力例**:
```
🎉 RAG Engine Web Appのデプロイが完了しました！

サービスURL:
バックエンド: https://rag-backend-1052146269330.asia-northeast1.run.app
フロントエンド: https://rag-frontend-1052146269330.asia-northeast1.run.app
```

### オプション2: 個別デプロイ

#### バックエンドのみデプロイ
```bash
cd rag-web-app/deploy
./deploy-backend.sh
```

**詳細処理**:
```bash
# 1. バックエンドディレクトリへ移動
cd ../backend

# 2. Dockerイメージのビルドとプッシュ
gcloud builds submit --tag asia-northeast1-docker.pkg.dev/${PROJECT_ID}/rag-app/rag-backend

# 3. Cloud Runにデプロイ
gcloud run deploy rag-backend \
  --image asia-northeast1-docker.pkg.dev/${PROJECT_ID}/rag-app/rag-backend \
  --platform managed \
  --region asia-northeast1 \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=${PROJECT_ID} \
  --set-env-vars APP_LOCATION=asia-northeast1 \
  --set-env-vars RAG_LOCATION=us-east4 \
  --memory 512Mi \
  --cpu 1 \
  --max-instances 10 \
  --timeout 120
```

**パラメータ説明**:
- `--allow-unauthenticated`: 認証なしでアクセス可能（社内利用）
- `--memory 512Mi`: メモリ割り当て（AI処理のため512MB）
- `--cpu 1`: CPU 1コア
- `--max-instances 10`: 最大インスタンス数（負荷に応じて自動スケール）
- `--timeout 120`: リクエストタイムアウト120秒（AI処理に時間がかかるため）

#### フロントエンドのみデプロイ

**注意**: バックエンドが先にデプロイされている必要があります。

```bash
cd rag-web-app/deploy
./deploy-frontend.sh
```

**詳細処理**:
```bash
# 1. バックエンドURLを取得
BACKEND_URL=$(gcloud run services describe rag-backend \
  --platform managed --region asia-northeast1 --format 'value(status.url)')

# 2. 環境変数ファイルを作成
cd ../frontend
echo "REACT_APP_API_URL=$BACKEND_URL" > .env.production

# 3. Dockerイメージのビルドとプッシュ
gcloud builds submit --tag asia-northeast1-docker.pkg.dev/${PROJECT_ID}/rag-app/rag-frontend

# 4. Cloud Runにデプロイ
gcloud run deploy rag-frontend \
  --image asia-northeast1-docker.pkg.dev/${PROJECT_ID}/rag-app/rag-frontend \
  --platform managed \
  --region asia-northeast1 \
  --allow-unauthenticated \
  --port 80 \
  --memory 256Mi \
  --cpu 1 \
  --max-instances 5
```

**パラメータ説明**:
- `--port 80`: Nginx標準ポート
- `--memory 256Mi`: 静的ファイル配信のため256MBで十分
- `--max-instances 5`: フロントエンドの最大インスタンス数

---

## ビルドプロセス詳細

### バックエンドビルド

**Dockerfile** (`backend/Dockerfile`):
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8080
CMD ["python", "main.py"]
```

**ビルド時間**: 約3-5分

**イメージサイズ**: 約400-500MB

### フロントエンドビルド

**Dockerfile** (`frontend/Dockerfile`):
```dockerfile
# Stage 1: Build
FROM node:18-alpine as build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN GENERATE_SOURCEMAP=false CI=false npm run build

# Stage 2: Serve
FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**ビルド時間**: 約5-8分（依存関係のインストールに時間がかかる）

**イメージサイズ**: 約30-40MB（マルチステージビルドで最適化）

**ビルド最適化フラグ**:
- `GENERATE_SOURCEMAP=false`: ソースマップを生成しない（セキュリティ・サイズ削減）
- `CI=false`: ビルド警告をエラーとして扱わない

---

## Cloud Build

### cloudbuild.yaml（参考）

フロントエンドには `cloudbuild.yaml` が含まれています：

```yaml
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-t', 'asia-northeast1-docker.pkg.dev/$PROJECT_ID/rag-app/rag-frontend', '.']
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', 'asia-northeast1-docker.pkg.dev/$PROJECT_ID/rag-app/rag-frontend']
images:
  - 'asia-northeast1-docker.pkg.dev/$PROJECT_ID/rag-app/rag-frontend'
```

ただし、デプロイスクリプトでは `gcloud builds submit` を使用しているため、このファイルは使用されていません。

---

## 環境変数

### バックエンド環境変数

Cloud Runデプロイ時に設定：

| 変数名 | 値 | 説明 |
|-------|---|------|
| `GOOGLE_CLOUD_PROJECT` | orbital-caldron-471512-s6 | GCPプロジェクトID |
| `APP_LOCATION` | asia-northeast1 | アプリリージョン |
| `RAG_LOCATION` | us-east4 | RAGコーパスのリージョン |
| `PORT` | 8080 | (自動設定) サーバーポート |

### フロントエンド環境変数

ビルド時に `.env.production` として設定：

| 変数名 | 値 | 説明 |
|-------|---|------|
| `REACT_APP_API_URL` | バックエンドURL | API エンドポイント |

**例**:
```bash
REACT_APP_API_URL=https://rag-backend-1052146269330.asia-northeast1.run.app
```

---

## 更新デプロイ

コードを更新した後、再度デプロイスクリプトを実行するだけで新しいバージョンがデプロイされます。

```bash
# 全体を再デプロイ
cd rag-web-app/deploy
./deploy-all.sh

# または個別に再デプロイ
./deploy-backend.sh
./deploy-frontend.sh
```

**Cloud Runの動作**:
- 新しいリビジョンが作成される
- トラフィックが自動的に新しいリビジョンに切り替わる
- 古いリビジョンは自動的に削除される（デフォルト設定）

---

## ロールバック

問題が発生した場合、以前のリビジョンにロールバックできます。

### 1. リビジョン一覧の確認
```bash
# バックエンド
gcloud run revisions list --service=rag-backend --region=asia-northeast1

# フロントエンド
gcloud run revisions list --service=rag-frontend --region=asia-northeast1
```

### 2. 特定のリビジョンにロールバック
```bash
# バックエンド
gcloud run services update-traffic rag-backend \
  --region=asia-northeast1 \
  --to-revisions=rag-backend-00001-abc=100

# フロントエンド
gcloud run services update-traffic rag-frontend \
  --region=asia-northeast1 \
  --to-revisions=rag-frontend-00001-xyz=100
```

### 3. カナリアデプロイ（段階的ロールアウト）
```bash
# 新リビジョンに50%、旧リビジョンに50%のトラフィックを振り分け
gcloud run services update-traffic rag-backend \
  --region=asia-northeast1 \
  --to-revisions=rag-backend-00002-new=50,rag-backend-00001-old=50
```

---

## トラブルシューティング

### 1. ビルドエラー

#### エラー: `gcloud builds submit` が失敗
**原因**: Cloud Build APIが無効化されている

**解決策**:
```bash
gcloud services enable cloudbuild.googleapis.com
```

#### エラー: `permission denied`
**原因**: 権限不足

**解決策**:
```bash
# 必要なロールを確認
gcloud projects get-iam-policy orbital-caldron-471512-s6 \
  --flatten="bindings[].members" \
  --filter="bindings.members:user:YOUR_EMAIL"

# ロールの追加（プロジェクトオーナーに依頼）
gcloud projects add-iam-policy-binding orbital-caldron-471512-s6 \
  --member="user:YOUR_EMAIL" \
  --role="roles/run.admin"
```

#### エラー: フロントエンドビルドが失敗
**原因**: メモリ不足またはnpmエラー

**解決策**:
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run build  # ローカルでビルドテスト
```

### 2. デプロイエラー

#### エラー: `Revision creation failed`
**原因**: メモリ不足、タイムアウト、または環境変数の問題

**解決策**:
```bash
# ログを確認
gcloud run services logs read rag-backend --region=asia-northeast1 --limit=50

# メモリを増やす
gcloud run services update rag-backend \
  --region=asia-northeast1 \
  --memory=1Gi
```

#### エラー: `Service deployment failed`
**原因**: イメージの問題

**解決策**:
```bash
# イメージの存在確認
gcloud artifacts docker images list asia-northeast1-docker.pkg.dev/orbital-caldron-471512-s6/rag-app

# イメージの削除と再ビルド
gcloud artifacts docker images delete \
  asia-northeast1-docker.pkg.dev/orbital-caldron-471512-s6/rag-app/rag-backend:latest

./deploy-backend.sh
```

### 3. 実行時エラー

#### エラー: `Internal Server Error (500)`
**原因**: Vertex AI APIエラー、RAGコーパスへのアクセスエラー

**解決策**:
```bash
# ログを確認
gcloud run services logs read rag-backend --region=asia-northeast1 --limit=50

# ヘルスチェック
curl https://rag-backend-1052146269330.asia-northeast1.run.app/health

# 環境変数を確認
gcloud run services describe rag-backend --region=asia-northeast1 --format=yaml | grep -A 10 env
```

#### エラー: CORSエラー
**原因**: フロントエンドからバックエンドへのアクセスが拒否されている

**解決策**:
バックエンドのCORS設定を確認（`backend/main.py:14-20`）
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # または特定のドメイン
    ...
)
```

#### エラー: フロントエンドがバックエンドに接続できない
**原因**: 環境変数 `REACT_APP_API_URL` が正しく設定されていない

**解決策**:
```bash
# フロントエンドを再ビルド
cd deploy
./deploy-frontend.sh

# 環境変数を手動確認
cd ../frontend
cat .env.production
```

### 4. パフォーマンス問題

#### 問題: 応答が遅い
**解決策**:
```bash
# メモリとCPUを増やす
gcloud run services update rag-backend \
  --region=asia-northeast1 \
  --memory=1Gi \
  --cpu=2

# 最小インスタンス数を設定（コールドスタート回避）
gcloud run services update rag-backend \
  --region=asia-northeast1 \
  --min-instances=1
```

#### 問題: タイムアウトエラー
**解決策**:
```bash
# タイムアウトを延長
gcloud run services update rag-backend \
  --region=asia-northeast1 \
  --timeout=300  # 5分
```

---

## 監視とログ

### Cloud Loggingでのログ確認

#### リアルタイムログ
```bash
# バックエンド
gcloud run services logs tail rag-backend --region=asia-northeast1

# フロントエンド
gcloud run services logs tail rag-frontend --region=asia-northeast1
```

#### 過去のログ検索
```bash
# 最新50件
gcloud run services logs read rag-backend --region=asia-northeast1 --limit=50

# エラーログのみ
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=rag-backend AND severity>=ERROR" --limit=50

# 特定期間のログ
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=rag-backend" \
  --format=json \
  --freshness=1d
```

### Cloud Monitoringでのメトリクス確認

Google Cloud コンソール → Cloud Run → サービス選択 → メトリクス

**確認できる情報**:
- リクエスト数
- レイテンシ（応答時間）
- エラー率
- CPU/メモリ使用率
- インスタンス数

### アラート設定（推奨）

```bash
# エラー率が5%を超えたらアラート
gcloud alpha monitoring policies create \
  --notification-channels=CHANNEL_ID \
  --display-name="RAG Backend Error Rate Alert" \
  --condition-display-name="Error rate > 5%" \
  --condition-threshold-value=0.05 \
  --condition-threshold-duration=300s
```

---

## CI/CD（将来の拡張）

### GitHub Actionsの例

`.github/workflows/deploy.yml`:
```yaml
name: Deploy to Cloud Run

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup gcloud
        uses: google-github-actions/setup-gcloud@v1
        with:
          service_account_key: ${{ secrets.GCP_SA_KEY }}
          project_id: orbital-caldron-471512-s6

      - name: Deploy backend
        run: |
          cd deploy
          ./deploy-backend.sh

      - name: Deploy frontend
        run: |
          cd deploy
          ./deploy-frontend.sh
```

---

## コスト最適化

### 現在のコスト構成

**月額推定コスト**（低～中程度の使用）:
- Cloud Run（バックエンド）: 約$5-20
- Cloud Run（フロントエンド）: 約$2-10
- Artifact Registry: 約$0.10/GB
- Cloud Build: 最初の120分/日は無料
- Vertex AI (Gemini): 使用量に応じて変動

### コスト削減のヒント

1. **最小インスタンス数を0に設定**（デフォルト）:
   ```bash
   --min-instances=0
   ```
   使用されない時間帯は自動的にスケールダウン

2. **最大インスタンス数を制限**:
   ```bash
   --max-instances=5  # 予期しないコスト増大を防ぐ
   ```

3. **古いイメージの削除**:
   ```bash
   # 30日以上前のイメージを削除
   gcloud artifacts docker images list asia-northeast1-docker.pkg.dev/orbital-caldron-471512-s6/rag-app \
     --filter="createTime<$(date -d '30 days ago' --iso-8601)" \
     --format="value(package)" | xargs -I {} gcloud artifacts docker images delete {}
   ```

---

## セキュリティベストプラクティス

### 1. 認証の追加（本番環境推奨）

```bash
# 認証を要求する
gcloud run services update rag-backend \
  --region=asia-northeast1 \
  --no-allow-unauthenticated

# サービスアカウントを使用したアクセス
gcloud run services add-iam-policy-binding rag-backend \
  --region=asia-northeast1 \
  --member="serviceAccount:frontend-sa@orbital-caldron-471512-s6.iam.gserviceaccount.com" \
  --role="roles/run.invoker"
```

### 2. カスタムドメインの設定

```bash
# ドメインマッピング
gcloud run domain-mappings create \
  --service=rag-frontend \
  --domain=chat.yourdomain.com \
  --region=asia-northeast1
```

### 3. シークレット管理

環境変数の代わりにSecret Managerを使用：
```bash
# シークレット作成
echo -n "your-api-key" | gcloud secrets create api-key --data-file=-

# Cloud Runで使用
gcloud run services update rag-backend \
  --region=asia-northeast1 \
  --update-secrets=API_KEY=api-key:latest
```

---

## チェックリスト

### デプロイ前
- [ ] gcloud CLIが最新版
- [ ] 正しいプロジェクトが設定されている
- [ ] 必要なAPIが有効化されている
- [ ] IAMロールが適切に設定されている
- [ ] ローカルでコードのテストが完了

### デプロイ後
- [ ] ヘルスチェックエンドポイントが正常に応答する
- [ ] フロントエンドからバックエンドへのアクセスが成功する
- [ ] RAG検索が正常に動作する
- [ ] ログにエラーがない
- [ ] 応答時間が許容範囲内

### 定期メンテナンス
- [ ] ログを定期的に確認
- [ ] 不要なイメージを削除
- [ ] コストレポートを確認
- [ ] セキュリティアップデートを適用

---

## サポート

問題が発生した場合:
1. [Architecture.md](Architecture.md) - システムアーキテクチャ
2. [API.md](API.md) - API仕様
3. [Google Cloud ドキュメント](https://cloud.google.com/docs)
4. Cloud Logsでエラーログを確認
