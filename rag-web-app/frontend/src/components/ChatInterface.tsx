import React, { useState, useRef, useEffect } from 'react';
import {
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Stack,
  IconButton,
  Card,
  CardContent,
  Chip,
  Avatar,
  Fade,
  Zoom,
  Container,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Send as SendIcon,
  Clear as ClearIcon,
  SmartToy as BotIcon,
  Psychology as PsychologyIcon,
} from '@mui/icons-material';
import axios from 'axios';
import MarkdownRenderer from './MarkdownRenderer';
import DigitalHeader from './DigitalHeader';
import WelcomeScreen from './WelcomeScreen';

interface Message {
  id: number;
  text: string;
  isUser: boolean;
  timestamp: Date;
  type?: 'internal' | 'general';
}

interface ChatResponse {
  response: string;
  status: string;
  type?: 'internal' | 'general';
}

interface HistoryMessage {
  role: string;
  content: string;
}

// タイピングインジケーターコンポーネント（ターミナルスタイル）
const TypingIndicator: React.FC = () => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 1,
      p: 1,
      '@keyframes bounce': {
        '0%, 80%, 100%': {
          transform: 'scale(0)',
          opacity: 0.5,
        },
        '40%': {
          transform: 'scale(1)',
          opacity: 1,
        },
      },
    }}
  >
    <Typography
      sx={{
        fontFamily: '"Share Tech Mono", monospace',
        fontSize: { xs: '0.8rem', sm: '0.9rem' },
        color: '#00ff41',
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
      }}
    >
      $ 処理中
      <Box
        sx={{
          display: 'inline-flex',
          gap: 0.5,
          ml: 0.5,
        }}
      >
        <Box
          sx={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            bgcolor: '#00ff41',
            animation: 'bounce 1.4s ease-in-out 0s infinite both',
          }}
        />
        <Box
          sx={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            bgcolor: '#00ff41',
            animation: 'bounce 1.4s ease-in-out 0.16s infinite both',
          }}
        />
        <Box
          sx={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            bgcolor: '#00ff41',
            animation: 'bounce 1.4s ease-in-out 0.32s infinite both',
          }}
        />
      </Box>
    </Typography>
  </Box>
);

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // セッションIDを生成（ページロード時に1回のみ）
  const [sessionId] = useState(() => {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  });
  const [conversationTurn, setConversationTurn] = useState(1);

  const scrollToBottom = () => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    // メッセージが存在する場合のみスクロール
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages]);

  // 会話履歴を最新10件に制限して取得
  const getConversationHistory = (): HistoryMessage[] => {
    // 最新10件のメッセージを取得
    const recentMessages = messages.slice(-10);

    return recentMessages.map(msg => ({
      role: msg.isUser ? 'user' : 'model',
      content: msg.text
    }));
  };

  const sendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now(),
      text: inputText,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputText;
    setInputText('');
    setIsLoading(true);
    setError(null);

    try {
      // 環境変数からAPI URLを取得
      const apiUrl = process.env.REACT_APP_API_URL ||
                     'https://rag-backend-1052146269330.asia-northeast1.run.app';

      // 会話履歴を取得（現在のメッセージを追加する前の状態）
      const history = getConversationHistory();

      console.log('API URL:', apiUrl);
      console.log('History:', history);

      const response = await axios.post<ChatResponse>(`${apiUrl}/chat`, {
        prompt: currentInput,
        history: history,
        session_id: sessionId,
        conversation_turn: conversationTurn,
      }, {
        timeout: 120000, // 120秒タイムアウト
        headers: {
          'Content-Type': 'application/json',
        },
      });

      // レスポンステキストからタイプを判定
      const responseText = response.data.response;
      let messageType: 'internal' | 'general' = 'general';

      if (responseText.includes('**[LiNKCREW-knowledge]**')) {
        messageType = 'internal';
      } else if (responseText.includes('**[一般回答]**')) {
        messageType = 'general';
      }

      const botMessage: Message = {
        id: Date.now() + 1,
        text: responseText,
        isUser: false,
        timestamp: new Date(),
        type: messageType,
      };

      setMessages(prev => [...prev, botMessage]);
      setConversationTurn(prev => prev + 1);
    } catch (error: any) {
      console.error('API Error:', error);
      let errorMessage = 'メッセージの送信に失敗しました。もう一度お試しください。';

      if (error.code === 'ECONNABORTED') {
        errorMessage = 'リクエストがタイムアウトしました。もう一度お試しください。';
      } else if (error.response) {
        // サーバーから応答があった場合
        errorMessage = `サーバーエラー (${error.response.status}): ${error.response.data?.message || error.response.statusText}`;
      } else if (error.request) {
        // リクエストは送られたが、応答がない場合
        errorMessage = 'サーバーに接続できません。ネットワーク接続を確認してください。';
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const clearMessages = () => {
    setMessages([]);
    setError(null);
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <Container
      maxWidth="lg"
      sx={{
        height: '100vh',
        maxHeight: '100vh',
        width: '100%',
        maxWidth: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 1,
        py: 2,
        px: { xs: 1, sm: 2 },
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <DigitalHeader />

      {/* Messages Area */}
      <Box
        ref={messagesContainerRef}
        sx={{
          flexGrow: 1,
          flexShrink: 1,
          minHeight: 0,
          overflowY: messages.length === 0 ? 'hidden' : 'auto',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: messages.length === 0 ? 'center' : 'flex-start',
          gap: { xs: 0.5, sm: 1 },
          px: { xs: 0.5, sm: 1 },
          width: '100%',
          background: 'transparent',
          // カスタムスクロールバー
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'rgba(0, 255, 65, 0.1)',
            borderRadius: '10px',
          },
          '&::-webkit-scrollbar-thumb': {
            background: 'rgba(0, 255, 65, 0.3)',
            borderRadius: '10px',
            '&:hover': {
              background: 'rgba(0, 255, 65, 0.5)',
            },
          },
        }}
      >
        {messages.length === 0 && <WelcomeScreen />}

        {messages.map((message) => (
          <Fade key={message.id} in timeout={300}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                mb: 0.5,
              }}
            >
              {/* ターミナルスタイルのメッセージ */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1,
                }}
              >
                <Typography
                  component="div"
                  sx={{
                    fontFamily: '"Share Tech Mono", monospace',
                    fontSize: { xs: '0.8rem', sm: '0.95rem' },
                    color: message.isUser ? '#00ff41' : '#ffffff',
                    textShadow: message.isUser
                      ? '0 0 10px #00ff41'
                      : '0 0 10px rgba(99, 102, 241, 0.8)',
                    lineHeight: 1.6,
                    wordBreak: 'break-word',
                    overflowWrap: 'break-word',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  <Box component="span" sx={{ color: message.isUser ? '#00ff41' : '#6366f1', mr: 1 }}>
                    {message.isUser ? '>' : '$'}
                  </Box>
                  {message.isUser ? (
                    message.text
                  ) : (
                    <Box component="span">
                      {/* AIメッセージはMarkdownRenderer使用 */}
                      <MarkdownRenderer content={message.text} />
                    </Box>
                  )}
                </Typography>
              </Box>

              {/* タイムスタンプと タイプバッジ */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  ml: 2,
                }}
              >
                {!message.isUser && (
                  <Chip
                    size="small"
                    label={message.type === 'internal' ? 'LiNKCREW-knowledge' : '一般回答'}
                    sx={{
                      fontSize: { xs: '0.6rem', sm: '0.65rem' },
                      height: { xs: 16, sm: 18 },
                      fontFamily: '"Share Tech Mono", monospace',
                      background: message.type === 'internal'
                        ? 'rgba(0, 255, 65, 0.2)'
                        : 'rgba(99, 102, 241, 0.2)',
                      color: message.type === 'internal' ? '#00ff41' : '#6366f1',
                      border: `1px solid ${message.type === 'internal' ? 'rgba(0, 255, 65, 0.5)' : 'rgba(99, 102, 241, 0.5)'}`,
                    }}
                  />
                )}
                <Typography
                  variant="caption"
                  sx={{
                    fontFamily: '"Share Tech Mono", monospace',
                    opacity: 0.5,
                    fontSize: { xs: '0.6rem', sm: '0.7rem' },
                    color: '#ffffff',
                  }}
                >
                  [{message.timestamp.toLocaleTimeString()}]
                </Typography>
              </Box>
            </Box>
          </Fade>
        ))}

        {isLoading && <TypingIndicator />}
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{
            my: 1,
            borderRadius: '12px',
            backdropFilter: 'blur(10px)',
            fontFamily: '"Share Tech Mono", monospace',
            fontSize: { xs: '0.75rem', sm: '0.85rem' },
          }}
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      )}

      {/* Input Area - ターミナルスタイル */}
      <Box
        sx={{
          mt: 2,
          p: { xs: 1, sm: 1.5 },
          background: 'rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(10px)',
          borderRadius: '8px',
          border: '1px solid rgba(0, 255, 65, 0.3)',
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              color: '#00ff41',
              fontFamily: '"Share Tech Mono", monospace',
              fontSize: { xs: '0.9rem', sm: '1rem' },
              mr: 0.5,
            }}
          >
            {'>'}
          </Box>
          <TextField
            fullWidth
            multiline
            maxRows={1}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="コマンドを入力..."
            disabled={isLoading}
            size={isMobile ? "small" : "medium"}
            sx={{
              '& .MuiOutlinedInput-root': {
                background: 'rgba(0, 0, 0, 0.5)',
                borderRadius: '4px',
                fontFamily: '"Share Tech Mono", monospace',
                color: '#00ff41',
                transition: 'all 0.3s ease',
                '&:hover': {
                  background: 'rgba(0, 0, 0, 0.6)',
                },
                '&.Mui-focused': {
                  background: 'rgba(0, 0, 0, 0.7)',
                },
                '& fieldset': {
                  borderColor: 'rgba(0, 255, 65, 0.3)',
                },
                '&:hover fieldset': {
                  borderColor: 'rgba(0, 255, 65, 0.5)',
                },
                '&.Mui-focused fieldset': {
                  borderColor: 'rgba(0, 255, 65, 0.8)',
                },
              },
              '& .MuiInputBase-input': {
                py: { xs: 0.75, sm: 1 },
                fontSize: { xs: '0.8rem', sm: '0.9rem' },
                fontFamily: '"Share Tech Mono", monospace',
                '&::placeholder': {
                  color: 'rgba(0, 255, 65, 0.5)',
                  opacity: 1,
                },
              },
            }}
          />
          <Button
            variant="contained"
            onClick={sendMessage}
            disabled={!inputText.trim() || isLoading}
            size={isMobile ? "small" : "medium"}
            sx={{
              minWidth: 'auto',
              px: { xs: 2, sm: 2.5 },
              py: { xs: 0.75, sm: 1 },
              borderRadius: '4px',
              background: 'rgba(0, 255, 65, 0.2)',
              border: '1px solid rgba(0, 255, 65, 0.5)',
              color: '#00ff41',
              fontFamily: '"Share Tech Mono", monospace',
              fontSize: { xs: '0.75rem', sm: '0.85rem' },
              boxShadow: '0 0 20px rgba(0, 255, 65, 0.3)',
              transition: 'all 0.3s ease',
              '&:hover': {
                background: 'rgba(0, 255, 65, 0.3)',
                boxShadow: '0 0 30px rgba(0, 255, 65, 0.5)',
              },
              '&:disabled': {
                background: 'rgba(255, 255, 255, 0.1)',
                color: 'rgba(255, 255, 255, 0.3)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
              },
            }}
          >
            送信
          </Button>
        </Stack>
      </Box>
    </Container>
  );
};

export default ChatInterface;
