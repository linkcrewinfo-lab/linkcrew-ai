# システムアーキテクチャ

## 概要

LiNKCREW RAG Engine Web Interfaceは、Vertex AI RAGを活用した社内情報検索チャットアプリケーションです。
マイクロサービスアーキテクチャを採用し、バックエンド（FastAPI）とフロントエンド（React）が独立してCloud Run上で動作します。

## アーキテクチャ図

```
┌─────────────────────────────────────────────────────────────────┐
│                           ユーザー                                │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS
                             ▼
                ┌────────────────────────────┐
                │   Cloud Run (Frontend)     │
                │  rag-frontend              │
                │  asia-northeast1           │
                │                            │
                │  ┌──────────────────────┐  │
                │  │  React SPA           │  │
                │  │  - Material-UI       │  │
                │  │  - TypeScript        │  │
                │  │  - ChatInterface     │  │
                │  └──────────────────────┘  │
                │  Nginx (Port 80)           │
                └─────────────┬──────────────┘
                              │ HTTPS
                              ▼
                ┌────────────────────────────┐
                │   Cloud Run (Backend)      │
                │  rag-backend               │
                │  asia-northeast1           │
                │                            │
                │  ┌──────────────────────┐  │
                │  │  FastAPI             │  │
                │  │  - CORS対応          │  │
                │  │  - 質問分類ロジック   │  │
                │  │  - RAG統合           │  │
                │  └──────────┬───────────┘  │
                │  Uvicorn (Port 8080)       │
                └─────────────┼──────────────┘
                              │
                              ▼
                ┌────────────────────────────┐
                │   Vertex AI (us-east4)     │
                │                            │
                │  ┌──────────────────────┐  │
                │  │  Gemini 2.5 Flash    │  │
                │  └──────────┬───────────┘  │
                │             │              │
                │  ┌──────────▼───────────┐  │
                │  │  RAG Corpus          │  │
                │  │  ID: 6917529027...   │  │
                │  │  (LiNKCREW知識ベース) │  │
                │  └──────────────────────┘  │
                └────────────────────────────┘
```

## コンポーネント詳細

### 1. フロントエンド (React SPA)

#### 技術スタック
- **React 18.2**: UI構築
- **TypeScript 4.9**: 型安全性
- **Material-UI v5**: UIコンポーネントライブラリ
- **Axios 1.6**: HTTPクライアント
- **Emotion**: CSS-in-JS スタイリング

#### 主要コンポーネント

##### App.tsx
- アプリケーションのルートコンポーネント
- Material-UIテーマの設定
- グラデーション背景とアニメーション
- レスポンシブデザイン設定

```typescript
const theme = createTheme({
  palette: {
    primary: { main: '#6366f1' },
  },
  breakpoints: {
    values: { xs: 0, sm: 600, md: 960, lg: 1280, xl: 1920 },
  },
});
```

##### ChatInterface.tsx (src/components/ChatInterface.tsx)
チャットUIの中核コンポーネント

**状態管理**:
- `messages`: メッセージ履歴配列
- `inputText`: 入力テキスト
- `isLoading`: API通信中フラグ
- `error`: エラーメッセージ

**主要機能**:
- メッセージ送信 (`sendMessage`)
- 自動スクロール
- タイピングインジケーター表示
- レスポンスタイプ判定 (LiNKCREW-knowledge / 一般回答)
- エラーハンドリング (タイムアウト、ネットワークエラー)

**API通信**:
```typescript
const apiUrl = process.env.REACT_APP_API_URL ||
               'https://rag-backend-1052146269330.asia-northeast1.run.app';
const response = await axios.post<ChatResponse>(`${apiUrl}/chat`, {
  prompt: inputText,
}, {
  timeout: 120000,
});
```

##### MarkdownRenderer.tsx (src/components/MarkdownRenderer.tsx)
AI応答のマークダウンレンダリング

**サポート形式**:
- 見出し (`#`, `##`, `###`)
- 箇条書き (`-`, `*`, 数字)
- コードブロック (` ``` `)
- インラインコード (`` ` ``)
- 太字 (`**text**`)
- テーブル、引用

**タグ処理**:
- `**[LiNKCREW-knowledge]**`: 社内情報タグを除去
- `**[一般回答]**`: 一般回答タグを除去

#### ビルドプロセス

**マルチステージDockerビルド** (frontend/Dockerfile):
```dockerfile
# Stage 1: Build
FROM node:18-alpine as build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN GENERATE_SOURCEMAP=false CI=false npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

**最適化**:
- `GENERATE_SOURCEMAP=false`: ソースマップ無効化（セキュリティ）
- `CI=false`: ビルド警告を無視
- マルチステージビルド: 最終イメージサイズ削減

#### Nginx設定 (frontend/nginx.conf)

```nginx
server {
    listen 80;
    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;  # SPAルーティング対応
    }
}
```

### 2. バックエンド (FastAPI)

#### 技術スタック
- **FastAPI 0.104.1**: Webフレームワーク
- **Uvicorn 0.24.0**: ASGIサーバー
- **google-genai**: Vertex AI SDK
- **Pydantic 2.5.0**: データバリデーション

#### ファイル構成

**main.py** (backend/main.py): 269行

#### アーキテクチャパターン

```
リクエスト → CORS Middleware → FastAPIルーティング
                                      ↓
                            質問分類 (is_linkcrew_related_question)
                                      ↓
                    ┌─────────────────┴─────────────────┐
                    │ LiNKCREW関連?                     │
                    └─────────────────┬─────────────────┘
                    ├─YES─────────────┤─────────NO──────┤
                    ▼                                    ▼
            try_rag_search()                   general_llm_response()
                    │                                    │
                    ▼                                    ▼
            RAG応答品質チェック                   一般LLM応答
                    │                                    │
            ┌───────┴───────┐                           │
            │ 関連性あり?    │                           │
            └───────┬───────┘                           │
            ├─YES───┤─NO────┤                           │
            ▼               ▼                           ▼
     [LiNKCREW-knowledge]  general_llm_response()  [一般回答]
```

#### 主要関数

##### 1. is_linkcrew_related_question(prompt: str) -> bool
**役割**: 質問がLiNKCREW関連かを判定

**判定ロジック**:
```python
linkcrew_specific_keywords = [
    "linkcrew", "リンククルー", "link crew",
    "交流会", "懇親会", "社内イベント", "会社のイベント", "社員旅行",
    ...
]
```

- "linkcrew"を含む → 即座にTrue
- イベント関連キーワード + コンテキストキーワード → True
- それ以外 → False

##### 2. try_rag_search(client, request) -> tuple[str, bool]
**役割**: RAGコーパスから情報検索

**RAGツール設定**:
```python
tools = [
    types.Tool(
        retrieval=types.Retrieval(
            vertex_rag_store=types.VertexRagStore(
                rag_resources=[
                    types.VertexRagStoreRagResource(
                        rag_corpus="projects/orbital-caldron-471512-s6/locations/us-east4/ragCorpora/6917529027641081856"
                    )
                ],
            )
        )
    )
]
```

**応答品質チェック**:
```python
# LiNKCREW関連コンテンツの検出
linkcrew_keywords = ["linkcrew", "リンククルー", "交流会", "イベント", ...]
has_linkcrew_content = any(keyword in response_text.lower() for keyword in linkcrew_keywords)

# 関連性が低い応答パターンの検出
irrelevant_patterns = [
    "提供された情報に", "記述はありません", "情報が見つかりません", ...
]
has_irrelevant_pattern = any(pattern in response_text for pattern in irrelevant_patterns)

# 最終判定
is_relevant = (
    len(response_text.strip()) > 50 and
    has_linkcrew_content and
    not has_irrelevant_pattern
)
```

**戻り値**: `(response_text, is_relevant)`

##### 3. general_llm_response(client, request) -> str
**役割**: 一般的なLLM応答生成（RAGツールなし）

**システムプロンプト**:
```python
system_prompt = """以下のガイドラインに従って質問に回答してください：
1. 質問に対して簡潔かつ正確に回答する
2. 自己紹介や役割の説明は不要
3. コードは質問で明示的に要求された場合のみ提供する
4. 日本語で分かりやすく説明する
5. 必要に応じてベストプラクティスを含める
"""
```

##### 4. chat_with_rag(request: PromptRequest) -> PromptResponse
**役割**: メインエンドポイント処理

**処理フロー**:
```python
1. Vertex AI Client初期化 (RAGリージョン: us-east4)
2. 質問分類: is_linkcrew_related_question()
3-A. LiNKCREW関連の場合:
     - try_rag_search() 実行
     - 応答があれば「[LiNKCREW-knowledge]」タグ付きで返却
     - なければ一般LLM応答にフォールバック
3-B. 一般質問の場合:
     - general_llm_response() 実行
     - 「[一般回答]」タグ付きで返却
```

#### エンドポイント

##### GET /
```json
{"message": "RAG Engine API is running"}
```

##### GET /health
```json
{
  "status": "healthy",
  "project_id": "orbital-caldron-471512-s6",
  "app_location": "asia-northeast1",
  "rag_location": "us-east4"
}
```

##### POST /chat
詳細は [API.md](API.md) を参照

#### CORS設定
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 本番環境では制限推奨
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

#### モデル設定

**使用モデル**: `gemini-2.5-flash`

**パラメータ**:
- `temperature`: 0.7 (デフォルト、リクエストで変更可能)
- `top_p`: 0.95
- `max_output_tokens`: 4000 (デフォルト、リクエストで変更可能)
- `safety_settings`: すべてOFF（社内利用のため）

**ストリーミング**:
```python
for chunk in client.models.generate_content_stream(
    model="gemini-2.5-flash",
    contents=contents,
    config=generate_content_config,
):
    if chunk.candidates and chunk.candidates[0].content:
        response_text += chunk.text
```

### 3. インフラストラクチャ (Google Cloud Platform)

#### GCPプロジェクト構成

**プロジェクトID**: `orbital-caldron-471512-s6`
**プロジェクト番号**: `1052146269330`

#### Cloud Run

##### バックエンドサービス
- **サービス名**: `rag-backend`
- **リージョン**: `asia-northeast1` (東京)
- **リソース**:
  - メモリ: 512Mi
  - CPU: 1
  - タイムアウト: 120秒
  - 最大インスタンス: 10
- **環境変数**:
  - `GOOGLE_CLOUD_PROJECT`: orbital-caldron-471512-s6
  - `APP_LOCATION`: asia-northeast1
  - `RAG_LOCATION`: us-east4
- **ポート**: 8080
- **認証**: 未認証アクセス許可

##### フロントエンドサービス
- **サービス名**: `rag-frontend`
- **リージョン**: `asia-northeast1` (東京)
- **リソース**:
  - メモリ: 256Mi
  - CPU: 1
  - 最大インスタンス: 5
- **ポート**: 80
- **認証**: 未認証アクセス許可

#### Artifact Registry

**リポジトリ**:
- 名前: `rag-app`
- 形式: Docker
- ロケーション: `asia-northeast1`
- URL: `asia-northeast1-docker.pkg.dev/orbital-caldron-471512-s6/rag-app`

**イメージ**:
- `rag-backend:latest`
- `rag-frontend:latest`

#### Vertex AI

##### RAGコーパス
- **ID**: `6917529027641081856`
- **リージョン**: `us-east4`
- **フルパス**: `projects/orbital-caldron-471512-s6/locations/us-east4/ragCorpora/6917529027641081856`
- **内容**: LiNKCREW社内情報（イベント、交流会等）

##### Gemini API
- **モデル**: `gemini-2.5-flash`
- **リージョン**: `us-east4` (RAGと同じ)
- **認証**: Application Default Credentials (ADC)

#### IAM & 権限

**必要なAPIの有効化** (deploy/setup.sh):
```bash
- run.googleapis.com          # Cloud Run
- cloudbuild.googleapis.com   # Cloud Build
- containerregistry.googleapis.com  # Container Registry
- aiplatform.googleapis.com   # Vertex AI
```

**サービスアカウント権限**:
```bash
- roles/aiplatform.user       # Vertex AI使用権限
```

## データフロー

### 1. ユーザー質問の送信

```
User → Frontend (React)
  ├─ ChatInterface.sendMessage()
  └─ axios.post('/chat', {prompt, max_tokens, temperature})
       │
       └→ Backend (FastAPI) POST /chat
```

### 2. バックエンド処理

```
FastAPI /chat エンドポイント
  │
  ├─ 1. Vertex AI Client初期化
  │     ├─ project: orbital-caldron-471512-s6
  │     ├─ location: us-east4 (RAG location)
  │     └─ vertexai: True
  │
  ├─ 2. 質問分類
  │     └─ is_linkcrew_related_question(prompt)
  │
  ├─ 3-A. LiNKCREW関連質問の場合
  │     ├─ try_rag_search()
  │     │   ├─ RAGツール設定 (corpus: 6917529027...)
  │     │   ├─ Gemini 2.5 Flash呼び出し (streaming)
  │     │   └─ 応答品質チェック
  │     │       ├─ LiNKCREWキーワード検出
  │     │       ├─ 無関連パターン検出
  │     │       └─ is_relevant判定
  │     │
  │     ├─ is_relevant == True
  │     │   └─ return "[LiNKCREW-knowledge]\n\n{response}"
  │     │
  │     └─ is_relevant == False
  │         └─ general_llm_response()
  │             └─ return "[一般回答]\n\n{response}"
  │
  └─ 3-B. 一般質問の場合
      └─ general_llm_response()
          ├─ システムプロンプト追加
          ├─ Gemini 2.5 Flash呼び出し (RAGなし)
          └─ return "[一般回答]\n\n{response}"
```

### 3. フロントエンド表示

```
Backend Response
  │
  └→ Frontend (ChatInterface)
      ├─ レスポンステキスト解析
      │   ├─ "[LiNKCREW-knowledge]" 検出 → type: 'internal'
      │   └─ "[一般回答]" 検出 → type: 'general'
      │
      ├─ Message オブジェクト作成
      │   ├─ id: timestamp
      │   ├─ text: response
      │   ├─ isUser: false
      │   ├─ timestamp: new Date()
      │   └─ type: 'internal' | 'general'
      │
      └─ MarkdownRenderer で表示
          ├─ タグ除去
          ├─ マークダウンパース
          └─ レンダリング
```

## セキュリティ

### 認証・認可
- **現状**: 未認証アクセス許可（社内利用）
- **推奨**: Google Cloud Identity-Aware Proxy (IAP) またはFirebase Authenticationの導入

### CORS
- **現状**: `allow_origins=["*"]`
- **推奨**: 本番環境では特定ドメインのみ許可

### API キー
- **現状**: Application Default Credentials (ADC)
- **推奨**: サービスアカウントの最小権限原則

### データ保護
- **通信**: HTTPS強制（Cloud Run標準）
- **ログ**: Cloud Logging（PII情報のマスキング推奨）

## パフォーマンス

### フロントエンド最適化
- コード分割: React.lazy() + Suspense（未実装）
- 画像最適化: WebP形式（該当なし）
- バンドルサイズ削減: Tree shaking（React Scripts標準）

### バックエンド最適化
- **ストリーミング**: Gemini APIのストリーミングレスポンス利用
- **タイムアウト**: 120秒（長時間処理対応）
- **非同期処理**: FastAPIの非同期エンドポイント

### キャッシング
- **現状**: なし
- **推奨**:
  - Cloud CDNでの静的コンテンツキャッシュ
  - Redisでの頻出質問キャッシュ

### スケーリング
- **Cloud Run自動スケーリング**:
  - バックエンド: 最大10インスタンス
  - フロントエンド: 最大5インスタンス
- **コールドスタート対策**: 最小インスタンス数設定（未実装）

## 監視・ロギング

### Cloud Logging
- アプリケーションログ自動収集
- ログレベル: INFO

### Cloud Monitoring
- Cloud Run標準メトリクス:
  - リクエスト数
  - レイテンシ
  - エラー率
  - CPU/メモリ使用率

### エラートラッキング
- **現状**: Cloud Error Reporting（自動）
- **推奨**: Sentryなどの専用ツール導入

## 拡張性

### 将来の拡張案

1. **マルチテナント対応**
   - ユーザー認証
   - ユーザー別会話履歴保存

2. **RAGコーパスの拡張**
   - 複数コーパス対応
   - 動的コーパス選択

3. **チャット履歴の永続化**
   - Cloud Firestore / Cloud SQL
   - ユーザー別履歴管理

4. **リアルタイムストリーミング**
   - WebSocket対応
   - Server-Sent Events (SSE)

5. **A/Bテスト**
   - 複数モデルの比較
   - プロンプトエンジニアリング最適化

6. **多言語対応**
   - i18n導入
   - 言語検出と自動切替

## トラブルシューティング

### よくある問題

#### 1. RAG検索が動作しない
- RAGリージョン (`us-east4`) とAPIコールリージョンの一致確認
- RAGコーパスIDの正確性確認
- Vertex AI APIの有効化確認

#### 2. CORS エラー
- バックエンドのCORS設定確認
- フロントエンドのAPI URLが正しいか確認

#### 3. タイムアウトエラー
- バックエンドのCloud Runタイムアウト設定確認（120秒）
- フロントエンドのAxiosタイムアウト設定確認（120秒）

#### 4. ビルドエラー
- `GENERATE_SOURCEMAP=false CI=false` の設定確認
- Node.js / npmバージョン確認

## 参考資料

- [FastAPI公式ドキュメント](https://fastapi.tiangolo.com/)
- [Vertex AI RAGドキュメント](https://cloud.google.com/vertex-ai/docs/rag)
- [Cloud Run公式ドキュメント](https://cloud.google.com/run/docs)
- [Material-UI](https://mui.com/)
