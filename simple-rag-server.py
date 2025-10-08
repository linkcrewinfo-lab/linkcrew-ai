#!/usr/bin/env python3

import http.server
import socketserver
import json
import urllib.parse
from http import HTTPStatus
import os
import logging

# 環境設定
PORT = int(os.environ.get('PORT', 8080))
PROJECT_ID = os.environ.get('GOOGLE_CLOUD_PROJECT', 'orbital-caldron-471512-s6')
LOCATION = os.environ.get('LOCATION', 'us-central1')

# ログ設定
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class RAGHandler(http.server.BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        """CORS preflight対応"""
        self.send_response(HTTPStatus.OK)
        self.send_cors_headers()
        self.end_headers()

    def do_GET(self):
        """GET request 処理"""
        if self.path == '/':
            self.send_json_response({"message": "RAG Engine API is running", "status": "healthy"})
        elif self.path == '/health':
            self.send_json_response({"status": "healthy", "project_id": PROJECT_ID})
        else:
            self.send_error(HTTPStatus.NOT_FOUND)

    def do_POST(self):
        """POST request 処理"""
        if self.path == '/chat':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)

            try:
                request_data = json.loads(post_data.decode('utf-8'))
                prompt = request_data.get('prompt', '')

                logger.info(f"Received prompt: {prompt[:100]}...")

                # シンプルなレスポンス（実際にはVertex AIと通信）
                response_text = f"RAG Engineからの応答: '{prompt}' についてお答えします。現在はデモモードで動作しています。実際のRAG機能を有効にするには、Vertex AIの設定が必要です。"

                response = {
                    "response": response_text,
                    "status": "success"
                }

                self.send_json_response(response)

            except json.JSONDecodeError:
                self.send_error(HTTPStatus.BAD_REQUEST, "Invalid JSON")
            except Exception as e:
                logger.error(f"Error processing request: {str(e)}")
                self.send_json_response(
                    {"error": f"処理中にエラーが発生しました: {str(e)}", "status": "error"},
                    HTTPStatus.INTERNAL_SERVER_ERROR
                )
        else:
            self.send_error(HTTPStatus.NOT_FOUND)

    def send_cors_headers(self):
        """CORS ヘッダーを送信"""
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def send_json_response(self, data, status_code=HTTPStatus.OK):
        """JSON レスポンスを送信"""
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_cors_headers()
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

if __name__ == '__main__':
    with socketserver.TCPServer(("", PORT), RAGHandler) as httpd:
        logger.info(f"RAG Engine API Server running at port {PORT}")
        logger.info(f"Project ID: {PROJECT_ID}")
        logger.info(f"Location: {LOCATION}")
        httpd.serve_forever()