# RAG Engine Web Interface

LiNKCREW社内情報を検索できるRAG（Retrieval-Augmented Generation）ベースのAIチャットアプリケーションです。
Vertex AI RAGコーパスを活用し、社内情報に関する質問には知識ベースから回答し、一般的な質問にはLLMで直接回答します。

## 構成

```
rag-web-app/
├── backend/          # FastAPI バックエンド (Python 3.11)
│   ├── main.py       # メインアプリケーション
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/         # React フロントエンド (TypeScript)
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── ChatInterface.tsx
│   │   │   └── MarkdownRenderer.tsx
│   │   └── index.tsx
│   ├── package.json
│   ├── Dockerfile    # マルチステージビルド (Node.js + Nginx)
│   └── nginx.conf
├── deploy/           # Cloud Run デプロイスクリプト
│   ├── setup.sh      # 初期セットアップ
│   ├── deploy-all.sh # 全体デプロイ
│   ├── deploy-backend.sh
│   ├── deploy-frontend.sh
│   └── deploy-source.sh
├── doc/              # ドキュメント
└── README.md
```

## アーキテクチャ

### バックエンド
- **フレームワーク**: FastAPI 0.104.1
- **AIエンジン**: Google Vertex AI (Gemini 2.5 Flash)
- **RAGコーパス**: Vertex AI RAG Store
- **デプロイ**: Cloud Run (asia-northeast1)
- **コンテナ**: Python 3.11-slim

### フロントエンド
- **フレームワーク**: React 18 + TypeScript
- **UI**: Material-UI (MUI) v5
- **HTTPクライアント**: Axios
- **ビルド**: マルチステージDockerビルド (Node.js → Nginx)
- **デプロイ**: Cloud Run (asia-northeast1)

### インフラ
- **GCPプロジェクト**: `orbital-caldron-471512-s6`
- **アプリリージョン**: `asia-northeast1` (東京)
- **RAGリージョン**: `us-east4`
- **RAGコーパスID**: `6917529027641081856`
- **コンテナレジストリ**: Artifact Registry (`asia-northeast1-docker.pkg.dev`)

## 機能

### インテリジェント回答ルーティング
1. **質問分類**: LiNKCREW関連かどうかを自動判定
2. **RAG検索**: 社内情報の場合、RAGコーパスから検索
3. **フォールバック**: RAGで関連情報が見つからない場合、一般LLMで回答
4. **応答タイプ表示**: UIで「LiNKCREW-knowledge」と「一般回答」を視覚的に区別

### UIの特徴
- グラデーション背景のモダンなデザイン
- タイピングインジケーター
- マークダウン形式の応答レンダリング
- レスポンシブデザイン（モバイル対応）
- タイムスタンプ表示

## セットアップ

### 前提条件
- Google Cloud Platform アカウント
- gcloud CLI インストール済み
- Docker (ローカル開発の場合)
- Node.js 18+ (ローカル開発の場合)
- Python 3.11+ (ローカル開発の場合)

### 初期セットアップ
```bash
cd deploy
./setup.sh
```

このスクリプトは以下を実行します：
- 必要なGCP APIの有効化 (Cloud Run, Cloud Build, Vertex AI等)
- IAMロールの設定
- Artifact Registryの設定

### ローカル開発

#### バックエンド
```bash
cd backend
pip install -r requirements.txt

# 環境変数を設定
export GOOGLE_CLOUD_PROJECT="orbital-caldron-471512-s6"
export APP_LOCATION="asia-northeast1"
export RAG_LOCATION="us-east4"

# 起動
python main.py
# または
uvicorn main:app --reload --port 8080
```

バックエンドは http://localhost:8080 で起動します。

#### フロントエンド
```bash
cd frontend
npm install

# 環境変数を設定（オプション）
echo "REACT_APP_API_URL=http://localhost:8080" > .env.local

npm start
```

フロントエンドは http://localhost:3000 で起動します。

### Cloud Runへのデプロイ

#### 全体デプロイ
```bash
cd deploy
./deploy-all.sh
```

#### 個別デプロイ
```bash
# バックエンドのみ
./deploy-backend.sh

# フロントエンドのみ（バックエンドが先にデプロイされている必要があります）
./deploy-frontend.sh
```

## API仕様

詳細は [doc/API.md](doc/API.md) を参照してください。

### 主要エンドポイント

#### `POST /chat`
プロンプトを送信してAI応答を取得

**リクエスト**:
```json
{
  "prompt": "LiNKCREWの最新イベントは？",
  "max_tokens": 4000,
  "temperature": 0.7
}
```

**レスポンス**:
```json
{
  "response": "**[LiNKCREW-knowledge]**\n\n...",
  "status": "success"
}
```

#### `GET /health`
ヘルスチェック

## 環境変数

### バックエンド
- `GOOGLE_CLOUD_PROJECT`: GCPプロジェクトID (デフォルト: `orbital-caldron-471512-s6`)
- `APP_LOCATION`: アプリケーションのリージョン (デフォルト: `asia-northeast1`)
- `RAG_LOCATION`: RAGコーパスのリージョン (デフォルト: `us-east4`)
- `PORT`: サーバーポート (デフォルト: `8080`)

### フロントエンド
- `REACT_APP_API_URL`: バックエンドAPIのURL (デフォルト: 本番バックエンドURL)

## トラブルシューティング

### ビルドエラー
```bash
# キャッシュをクリアして再ビルド
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run build
```

### デプロイエラー
```bash
# Cloud Buildのログを確認
gcloud builds list --limit=5
gcloud builds log [BUILD_ID]

# Cloud Runのログを確認
gcloud run services logs read rag-backend --region=asia-northeast1
gcloud run services logs read rag-frontend --region=asia-northeast1
```

## アーキテクチャドキュメント

詳細な技術ドキュメントは `doc/` ディレクトリを参照してください：
- [Architecture.md](doc/Architecture.md) - システムアーキテクチャの詳細
- [API.md](doc/API.md) - API仕様とエンドポイント詳細
- [Deployment.md](doc/Deployment.md) - デプロイメント手順とCI/CD

## ライセンス

内部使用のみ