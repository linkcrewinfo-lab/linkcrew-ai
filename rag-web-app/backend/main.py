from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from google import genai
from google.genai import types
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="RAG Engine API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT", "orbital-caldron-471512-s6")
APP_LOCATION = os.getenv("APP_LOCATION", "asia-northeast1")
RAG_LOCATION = os.getenv("RAG_LOCATION", "us-east4")

class PromptRequest(BaseModel):
    prompt: str
    max_tokens: int = 4000
    temperature: float = 0.7

class PromptResponse(BaseModel):
    response: str
    status: str

@app.get("/")
async def root():
    return {"message": "RAG Engine API is running"}

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "project_id": PROJECT_ID,
        "app_location": APP_LOCATION,
        "rag_location": RAG_LOCATION
    }

async def try_rag_search(client, request: PromptRequest) -> tuple[str, bool]:
    """RAG検索を試行し、結果と成功フラグを返す"""
    try:
        contents = [
            types.Content(
                role="user",
                parts=[
                    types.Part(text=request.prompt)
                ]
            )
        ]

        # RAG tool configuration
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

        generate_content_config = types.GenerateContentConfig(
            temperature=request.temperature,
            top_p=0.95,
            max_output_tokens=request.max_tokens,
            safety_settings=[
                types.SafetySetting(
                    category="HARM_CATEGORY_HATE_SPEECH",
                    threshold="OFF"
                ),
                types.SafetySetting(
                    category="HARM_CATEGORY_DANGEROUS_CONTENT",
                    threshold="OFF"
                ),
                types.SafetySetting(
                    category="HARM_CATEGORY_SEXUALLY_EXPLICIT",
                    threshold="OFF"
                ),
                types.SafetySetting(
                    category="HARM_CATEGORY_HARASSMENT",
                    threshold="OFF"
                )
            ],
            tools=tools,
        )

        # Generate response with streaming
        response_text = ""
        for chunk in client.models.generate_content_stream(
            model="gemini-2.5-flash",
            contents=contents,
            config=generate_content_config,
        ):
            if not chunk.candidates or not chunk.candidates[0].content or not chunk.candidates[0].content.parts:
                continue
            response_text += chunk.text

        # RAG応答の品質をチェック（改良版）
        # LiNKCREW関連の内容が含まれているかチェック
        linkcrew_keywords = ["linkcrew", "リンククルー", "交流会", "イベント", "旅行", "社内", "最新のイベント", "イベント情報"]
        has_linkcrew_content = any(keyword in response_text.lower() for keyword in linkcrew_keywords)

        # 関連性が低い応答のパターンをチェック
        irrelevant_patterns = [
            "提供された情報に",
            "記述はありません",
            "資料は",
            "に関するものです",
            "情報が見つかりません",
            "申し訳ございません",
            "お答えできません"
        ]
        has_irrelevant_pattern = any(pattern in response_text for pattern in irrelevant_patterns)

        # LiNKCREWに関連し、かつ適切な情報が含まれている場合のみRAG応答とする
        is_relevant = (
            len(response_text.strip()) > 50 and
            has_linkcrew_content and
            not has_irrelevant_pattern
        )

        return response_text, is_relevant
    except Exception as e:
        logger.warning(f"RAG search failed: {str(e)}")
        return "", False

async def general_llm_response(client, request: PromptRequest) -> str:
    """一般的なLLM応答を生成"""
    system_prompt = """以下のガイドラインに従って質問に回答してください：

1. 質問に対して簡潔かつ正確に回答する
2. 自己紹介や役割の説明は不要
3. コードは質問で明示的に要求された場合のみ提供する
4. 日本語で分かりやすく説明する
5. 必要に応じてベストプラクティスを含める"""

    contents = [
        types.Content(
            role="user",
            parts=[
                types.Part(text=f"{system_prompt}\n\n質問: {request.prompt}")
            ]
        )
    ]

    generate_content_config = types.GenerateContentConfig(
        temperature=request.temperature,
        top_p=0.95,
        max_output_tokens=request.max_tokens,
        safety_settings=[
            types.SafetySetting(
                category="HARM_CATEGORY_HATE_SPEECH",
                threshold="OFF"
            ),
            types.SafetySetting(
                category="HARM_CATEGORY_DANGEROUS_CONTENT",
                threshold="OFF"
            ),
            types.SafetySetting(
                category="HARM_CATEGORY_SEXUALLY_EXPLICIT",
                threshold="OFF"
            ),
            types.SafetySetting(
                category="HARM_CATEGORY_HARASSMENT",
                threshold="OFF"
            )
        ],
    )

    # Generate response with streaming (without RAG tools)
    response_text = ""
    for chunk in client.models.generate_content_stream(
        model="gemini-2.5-flash",
        contents=contents,
        config=generate_content_config,
    ):
        if not chunk.candidates or not chunk.candidates[0].content or not chunk.candidates[0].content.parts:
            continue
        response_text += chunk.text

    return response_text

def is_linkcrew_related_question(prompt: str) -> bool:
    """質問がLiNKCREW関連かどうかを判定"""
    prompt_lower = prompt.lower()

    # LiNKCREWに直接関連するキーワードのみに限定
    linkcrew_specific_keywords = [
        "linkcrew", "リンククルー", "リンク クルー", "link crew",
        "交流会", "懇親会", "社内イベント", "会社のイベント", "社員旅行",
        "linkcrewの", "linkcrewに", "linkcrewで", "linkcrewが",
        "linkcrewのイベント", "linkcrewの最新", "linkcrewについて"
    ]

    # LiNKCREWを含む質問の場合、さらに詳細チェック
    if "linkcrew" in prompt_lower:
        return True

    # イベント関連の質問かつLiNKCREWに関連する可能性がある場合
    event_related_keywords = ["最新のイベント", "イベント情報", "イベントについて", "イベントを", "イベントの"]
    if any(keyword in prompt_lower for keyword in event_related_keywords):
        # コンテキストからLiNKCREW関連か判定
        context_keywords = ["linkcrew", "リンククルー", "社内", "会社", "交流会", "懇親会"]
        if any(keyword in prompt_lower for keyword in context_keywords):
            return True

    # 明確にLiNKCREWに関連する質問のみTrue
    return any(keyword in prompt_lower for keyword in linkcrew_specific_keywords)

@app.post("/chat", response_model=PromptResponse)
async def chat_with_rag(request: PromptRequest):
    try:
        logger.info(f"Received prompt: {request.prompt[:100]}...")

        # Initialize Vertex AI client with new SDK (using RAG location)
        client = genai.Client(
            vertexai=True,
            project=PROJECT_ID,
            location=RAG_LOCATION,
        )

        # 質問がLiNKCREW関連かどうかを事前判定
        if is_linkcrew_related_question(request.prompt):
            logger.info("Question seems LiNKCREW-related, trying RAG search")
            # まずRAG検索を試行
            rag_response, is_rag_relevant = await try_rag_search(client, request)

            # LiNKCREW関連の質問の場合、RAGレスポンスがあれば常にLiNKCREW-knowledgeとして扱う
            if rag_response and len(rag_response.strip()) > 20:
                logger.info("Using RAG response for LiNKCREW question")
                return PromptResponse(
                    response=f"**[LiNKCREW-knowledge]**\n\n{rag_response}",
                    status="success"
                )
            else:
                logger.info("No RAG response available, falling back to general LLM")
                general_response = await general_llm_response(client, request)
                return PromptResponse(
                    response=f"**[一般回答]**\n\n{general_response}",
                    status="success"
                )
        else:
            logger.info("Question not LiNKCREW-related, using general LLM directly")
            general_response = await general_llm_response(client, request)
            return PromptResponse(
                response=f"**[一般回答]**\n\n{general_response}",
                status="success"
            )

    except Exception as e:
        logger.error(f"Error processing prompt: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"RAG Engine処理中にエラーが発生しました: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8080))
    uvicorn.run(app, host="0.0.0.0", port=port)