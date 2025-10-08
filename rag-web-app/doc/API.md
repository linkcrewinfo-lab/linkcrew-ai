# API仕様書

## 概要

RAG Engine Web Interface APIは、FastAPIで構築されたRESTful APIです。
Vertex AI Gemini 2.5 Flashモデルを使用し、RAGコーパスとの統合により社内情報検索機能を提供します。

**ベースURL**:
- 本番環境: `https://rag-backend-1052146269330.asia-northeast1.run.app`
- ローカル環境: `http://localhost:8080`

**認証**: なし（社内利用のため未認証）

**Content-Type**: `application/json`

---

## エンドポイント一覧

| メソッド | エンドポイント | 説明 |
|---------|--------------|------|
| GET     | `/`          | ルートエンドポイント（APIステータス確認） |
| GET     | `/health`    | ヘルスチェック |
| POST    | `/chat`      | チャット（プロンプト送信と応答取得） |

---

## エンドポイント詳細

### 1. GET /

APIの動作確認用ルートエンドポイント

#### リクエスト例
```bash
curl https://rag-backend-1052146269330.asia-northeast1.run.app/
```

#### レスポンス
**ステータスコード**: `200 OK`

```json
{
  "message": "RAG Engine API is running"
}
```

---

### 2. GET /health

ヘルスチェックエンドポイント。APIの状態とプロジェクト設定を返します。

#### リクエスト例
```bash
curl https://rag-backend-1052146269330.asia-northeast1.run.app/health
```

#### レスポンス
**ステータスコード**: `200 OK`

```json
{
  "status": "healthy",
  "project_id": "orbital-caldron-471512-s6",
  "app_location": "asia-northeast1",
  "rag_location": "us-east4"
}
```

#### レスポンスフィールド
| フィールド | 型 | 説明 |
|-----------|---|------|
| status | string | APIの状態（"healthy"） |
| project_id | string | GCPプロジェクトID |
| app_location | string | アプリケーションのリージョン |
| rag_location | string | RAGコーパスのリージョン |

---

### 3. POST /chat

プロンプトを送信してAI応答を取得するメインエンドポイント

#### リクエスト

**Content-Type**: `application/json`

##### リクエストボディ (PromptRequest)
```json
{
  "prompt": "LiNKCREWの最新イベントについて教えてください",
  "max_tokens": 4000,
  "temperature": 0.7
}
```

##### パラメータ
| フィールド | 型 | 必須 | デフォルト | 説明 |
|-----------|---|------|-----------|------|
| prompt | string | ✓ | - | ユーザーの質問・プロンプト |
| max_tokens | integer | - | 4000 | 生成する最大トークン数（1-8192） |
| temperature | float | - | 0.7 | 生成のランダム性（0.0-1.0）。高いほど創造的 |

#### レスポンス

**ステータスコード**: `200 OK`

##### レスポンスボディ (PromptResponse)

**LiNKCREW関連情報の場合**:
```json
{
  "response": "**[LiNKCREW-knowledge]**\n\nLiNKCREWの最新イベントは以下の通りです：\n\n- イベント名：2024年度社員交流会\n- 日時：2024年10月15日 18:00-20:00\n- 場所：東京オフィス 5F会議室\n- 内容：新入社員との交流、BBQ、懇親会",
  "status": "success"
}
```

**一般的な質問の場合**:
```json
{
  "response": "**[一般回答]**\n\nPythonの仮想環境とは、プロジェクトごとに独立したPython環境を作成する仕組みです。\n\n## メリット\n1. 依存関係の競合を防ぐ\n2. プロジェクトごとに異なるパッケージバージョンを使用可能\n3. システムPythonを汚染しない",
  "status": "success"
}
```

##### レスポンスフィールド
| フィールド | 型 | 説明 |
|-----------|---|------|
| response | string | AI生成の応答テキスト（マークダウン形式） |
| status | string | 処理ステータス（"success"） |

##### 応答タグ
レスポンステキストには以下のタグが含まれる可能性があります：

- `**[LiNKCREW-knowledge]**`: RAGコーパスから取得した社内情報に基づく回答
- `**[一般回答]**`: RAGを使用しない一般的なLLM応答

#### エラーレスポンス

**ステータスコード**: `500 Internal Server Error`

```json
{
  "detail": "RAG Engine処理中にエラーが発生しました: [エラーメッセージ]"
}
```

#### リクエスト例

##### cURL
```bash
curl -X POST https://rag-backend-1052146269330.asia-northeast1.run.app/chat \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "LiNKCREWの交流会について教えて",
    "max_tokens": 2000,
    "temperature": 0.5
  }'
```

##### Python (Requests)
```python
import requests

url = "https://rag-backend-1052146269330.asia-northeast1.run.app/chat"
payload = {
    "prompt": "LiNKCREWの交流会について教えて",
    "max_tokens": 2000,
    "temperature": 0.5
}

response = requests.post(url, json=payload)
data = response.json()
print(data["response"])
```

##### JavaScript (Axios)
```javascript
import axios from 'axios';

const apiUrl = 'https://rag-backend-1052146269330.asia-northeast1.run.app';

const response = await axios.post(`${apiUrl}/chat`, {
  prompt: 'LiNKCREWの交流会について教えて',
  max_tokens: 2000,
  temperature: 0.5
}, {
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json'
  }
});

console.log(response.data.response);
```

---

## 質問分類ロジック

APIは質問を自動的に分類し、適切な応答方法を選択します。

### LiNKCREW関連質問の判定

以下のキーワードを含む質問はLiNKCREW関連と判定されます：

**直接的なキーワード**:
- `linkcrew`, `リンククルー`, `link crew`
- `交流会`, `懇親会`, `社内イベント`, `会社のイベント`, `社員旅行`

**コンテキストキーワード** (イベント関連と組み合わせ):
- イベント関連: `最新のイベント`, `イベント情報`, `イベントについて`
- コンテキスト: `社内`, `会社`, `交流会`, `懇親会`

### 処理フロー

```
質問受信
  │
  ├─ is_linkcrew_related_question() による分類
  │
  ├─ LiNKCREW関連 → try_rag_search()
  │   ├─ RAGコーパスから検索
  │   ├─ 応答品質チェック
  │   │   ├─ LiNKCREWキーワード含有確認
  │   │   ├─ 無関連パターン検出
  │   │   └─ 50文字以上の応答
  │   │
  │   ├─ 品質OK → [LiNKCREW-knowledge] タグ付きで返却
  │   └─ 品質NG → general_llm_response() へフォールバック
  │
  └─ 一般質問 → general_llm_response()
      └─ [一般回答] タグ付きで返却
```

---

## RAG応答品質チェック

RAG検索の結果は以下の基準で品質評価されます：

### 合格基準（すべて満たす必要あり）

1. **応答長**: 50文字以上
2. **LiNKCREW関連コンテンツ含有**:
   - `linkcrew`, `リンククルー`, `交流会`, `イベント`, `旅行`, `社内` など
3. **無関連パターン不在**:
   - 以下のフレーズを含まない:
     - `提供された情報に`
     - `記述はありません`
     - `資料は`
     - `に関するものです`
     - `情報が見つかりません`
     - `申し訳ございません`
     - `お答えできません`

### 品質チェック失敗時の動作

RAG応答が品質基準を満たさない場合、自動的に一般LLM応答にフォールバックします。
この場合、応答には `**[一般回答]**` タグが付与されます。

---

## データモデル

### PromptRequest
```python
class PromptRequest(BaseModel):
    prompt: str
    max_tokens: int = 4000
    temperature: float = 0.7
```

### PromptResponse
```python
class PromptResponse(BaseModel):
    response: str
    status: str
```

---

## レート制限

**現状**: なし

**推奨**:
- ユーザーあたり: 60リクエスト/分
- IPアドレスあたり: 100リクエスト/分

実装には [slowapi](https://github.com/laurentS/slowapi) などのライブラリを使用できます。

---

## CORS設定

現在、すべてのオリジンからのアクセスを許可しています：

```python
allow_origins=["*"]
allow_credentials=True
allow_methods=["*"]
allow_headers=["*"]
```

**本番環境での推奨設定**:
```python
allow_origins=[
    "https://rag-frontend-1052146269330.asia-northeast1.run.app",
    "https://your-custom-domain.com"
]
```

---

## タイムアウト

### バックエンド
- **Cloud Runタイムアウト**: 120秒
- **Vertex AI APIタイムアウト**: デフォルト（約60秒）

### フロントエンド推奨設定
- **Axiosタイムアウト**: 120000ms (120秒)

```javascript
axios.post(url, data, { timeout: 120000 })
```

---

## エラーハンドリング

### HTTPステータスコード

| コード | 説明 |
|-------|------|
| 200 | 成功 |
| 422 | バリデーションエラー（Pydantic） |
| 500 | サーバーエラー（AI処理失敗等） |

### エラーレスポンス形式

**FastAPI標準エラー** (422):
```json
{
  "detail": [
    {
      "loc": ["body", "prompt"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

**カスタムエラー** (500):
```json
{
  "detail": "RAG Engine処理中にエラーが発生しました: [エラー詳細]"
}
```

---

## ベストプラクティス

### 1. タイムアウトの設定
長時間処理に対応するため、十分なタイムアウト値を設定してください。
```javascript
const response = await axios.post(url, data, {
  timeout: 120000  // 120秒
});
```

### 2. エラーハンドリング
```javascript
try {
  const response = await axios.post(url, data);
  // 成功時の処理
} catch (error) {
  if (error.code === 'ECONNABORTED') {
    // タイムアウトエラー
  } else if (error.response) {
    // サーバーエラー (4xx, 5xx)
    console.error(error.response.status, error.response.data);
  } else if (error.request) {
    // ネットワークエラー
  }
}
```

### 3. リトライロジック
一時的なエラーに対応するため、エクスポネンシャルバックオフでリトライを実装することを推奨します。

```javascript
async function chatWithRetry(prompt, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await axios.post(url, { prompt });
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
    }
  }
}
```

### 4. プロンプトの最適化

**推奨プロンプト形式**:
- 明確で具体的な質問
- 適切なコンテキスト提供
- 簡潔な表現

**良い例**:
```json
{
  "prompt": "LiNKCREWの2024年10月開催予定のイベント一覧を教えてください"
}
```

**悪い例**:
```json
{
  "prompt": "イベント"  // 曖昧すぎる
}
```

---

## セキュリティ

### 現在の実装
- **認証**: なし（社内利用のため）
- **CORS**: すべてのオリジン許可
- **レート制限**: なし

### 本番環境での推奨事項
1. **認証の実装**:
   - Google Cloud Identity-Aware Proxy (IAP)
   - Firebase Authentication
   - API Key認証

2. **CORS制限**:
   ```python
   allow_origins=["https://your-frontend-domain.com"]
   ```

3. **レート制限**:
   ```python
   from slowapi import Limiter
   limiter = Limiter(key_func=get_remote_address)

   @app.post("/chat")
   @limiter.limit("60/minute")
   async def chat_with_rag(...):
       ...
   ```

4. **入力バリデーション強化**:
   - プロンプト長制限（例: 5000文字以内）
   - 悪意のある入力のフィルタリング

---

## 監視・ロギング

### ログ出力

APIは以下の情報をCloud Loggingに出力します：

```python
logger.info(f"Received prompt: {request.prompt[:100]}...")
logger.info("Question seems LiNKCREW-related, trying RAG search")
logger.info("Using RAG response for LiNKCREW question")
logger.warning(f"RAG search failed: {str(e)}")
logger.error(f"Error processing prompt: {str(e)}")
```

### メトリクス

Cloud Monitoringで以下を監視：
- リクエスト数
- レスポンスタイム
- エラー率
- メモリ使用量

---

## 変更履歴

| バージョン | 日付 | 変更内容 |
|-----------|------|---------|
| 1.0.0 | 2024-09 | 初期リリース |

---

## サポート

問題が発生した場合は、以下を確認してください：

1. [Architecture.md](Architecture.md) - システムアーキテクチャ
2. [Deployment.md](Deployment.md) - デプロイメント手順
3. Cloud Logsでのエラーログ確認
4. ヘルスチェックエンドポイント (`GET /health`) での状態確認
