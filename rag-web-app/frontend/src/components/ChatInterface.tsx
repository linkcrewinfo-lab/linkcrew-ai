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

// タイピングインジケーターコンポーネント
const TypingIndicator: React.FC = () => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 0.5,
      p: 2,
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
    <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
      <BotIcon sx={{ fontSize: 16 }} />
    </Avatar>
    <Box
      sx={{
        background: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '20px 20px 20px 5px',
        p: 2,
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
      }}
    >
      <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            animation: 'bounce 1.4s ease-in-out 0s infinite both',
          }}
        />
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            animation: 'bounce 1.4s ease-in-out 0.16s infinite both',
          }}
        />
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            animation: 'bounce 1.4s ease-in-out 0.32s infinite both',
          }}
        />
        <Typography variant="caption" sx={{ ml: 1, color: 'text.secondary' }}>
          考え中...
        </Typography>
      </Box>
    </Box>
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

  const sendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now(),
      text: inputText,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);
    setError(null);

    try {
      // 環境変数からAPI URLを取得
      const apiUrl = process.env.REACT_APP_API_URL ||
                     'https://rag-backend-1052146269330.asia-northeast1.run.app';

      console.log('API URL:', apiUrl);
      const response = await axios.post<ChatResponse>(`${apiUrl}/chat`, {
        prompt: inputText,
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
      <Paper
        elevation={0}
        sx={{
          mb: 2,
          p: { xs: 1.5, sm: 2 },
          background: 'rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(20px)',
          borderRadius: '20px',
          border: '1px solid rgba(255, 255, 255, 0.2)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
          <Avatar
            sx={{
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              width: { xs: 36, sm: 48 },
              height: { xs: 36, sm: 48 },
              boxShadow: '0 8px 32px rgba(99, 102, 241, 0.3)',
            }}
          >
            <BotIcon sx={{ fontSize: { xs: 18, sm: 24 } }} />
          </Avatar>
          <Typography
            variant={isMobile ? "h6" : "h5"}
            sx={{
              color: 'white',
              fontWeight: 700,
              textShadow: '0 2px 4px rgba(0,0,0,0.3)',
            }}
          >
            LiNKCREW-AI
          </Typography>
        </Box>
      </Paper>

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
          gap: { xs: 1, sm: 1.5 },
          px: { xs: 0.5, sm: 1 },
          width: '100%',
          // カスタムスクロールバー
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '10px',
          },
          '&::-webkit-scrollbar-thumb': {
            background: 'rgba(255, 255, 255, 0.3)',
            borderRadius: '10px',
            '&:hover': {
              background: 'rgba(255, 255, 255, 0.5)',
            },
          },
        }}
      >
        {messages.length === 0 && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              color: 'white',
              py: { xs: 4, sm: 6 },
            }}
          >
            <PsychologyIcon
              sx={{
                fontSize: { xs: 48, sm: 64, md: 80 },
                mb: 2,
                opacity: 0.7,
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))',
              }}
            />
            <Typography
              variant={isMobile ? "h6" : "h4"}
              sx={{
                mb: 1,
                fontWeight: 600,
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
              }}
            >
              こんにちは！
            </Typography>
            <Typography
              variant="body1"
              sx={{
                opacity: 0.8,
                fontSize: { xs: '0.875rem', sm: '1rem' },
                textShadow: '0 1px 2px rgba(0,0,0,0.3)',
              }}
            >
              何かご質問はありますか？
            </Typography>
          </Box>
        )}

        {messages.map((message) => (
          <Fade key={message.id} in timeout={300}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: message.isUser ? 'flex-end' : 'flex-start',
                alignItems: 'flex-start',
                gap: 1,
                mb: 1,
              }}
            >
              {!message.isUser && (
                <Avatar
                  sx={{
                    width: { xs: 28, sm: 32 },
                    height: { xs: 28, sm: 32 },
                    bgcolor: 'primary.main',
                    mt: 0.5,
                  }}
                >
                  <BotIcon sx={{ fontSize: { xs: 14, sm: 16 } }} />
                </Avatar>
              )}

              <Paper
                elevation={0}
                sx={{
                  p: { xs: 1.5, sm: 2 },
                  maxWidth: { xs: '85%', sm: '75%', md: '70%' },
                  width: 'fit-content',
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  background: message.isUser
                    ? 'rgba(99, 102, 241, 0.7)'
                    : 'rgba(255, 255, 255, 0.1)',
                  color: 'white',
                  borderRadius: message.isUser ? '20px 20px 5px 20px' : '20px 20px 20px 5px',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  boxShadow: message.isUser
                    ? '0 8px 32px rgba(99, 102, 241, 0.3)'
                    : '0 4px 20px rgba(0, 0, 0, 0.1)',
                  transition: 'transform 0.2s ease',
                  '&:hover': {
                    transform: 'translateY(-1px)',
                  },
                }}
              >
                {!message.isUser && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, gap: 1 }}>
                    <Chip
                      size="small"
                      label={message.type === 'internal' ? '📚 LiNKCREW-knowledge' : '🌐 一般回答'}
                      sx={{
                        fontSize: { xs: '0.65rem', sm: '0.7rem' },
                        height: { xs: 18, sm: 20 },
                        background: message.type === 'internal'
                          ? 'rgba(76, 175, 80, 0.2)'
                          : 'rgba(33, 150, 243, 0.2)',
                        color: 'white',
                        border: `1px solid ${message.type === 'internal' ? 'rgba(76, 175, 80, 0.5)' : 'rgba(33, 150, 243, 0.5)'}`,
                      }}
                    />
                  </Box>
                )}

                {message.isUser ? (
                  <Typography
                    variant="body1"
                    sx={{
                      lineHeight: 1.6,
                      fontSize: { xs: '0.875rem', sm: '1rem' },
                    }}
                  >
                    {message.text}
                  </Typography>
                ) : (
                  <MarkdownRenderer content={message.text} />
                )}

                <Typography
                  variant="caption"
                  sx={{
                    mt: 1,
                    display: 'block',
                    opacity: 0.7,
                    textAlign: message.isUser ? 'right' : 'left',
                    fontSize: { xs: '0.65rem', sm: '0.75rem' },
                  }}
                >
                  {message.timestamp.toLocaleTimeString()}
                </Typography>
              </Paper>

              {message.isUser && (
                <Avatar
                  sx={{
                    width: { xs: 28, sm: 32 },
                    height: { xs: 28, sm: 32 },
                    bgcolor: 'secondary.main',
                    mt: 0.5,
                  }}
                >
                  <Typography variant="caption" sx={{ fontSize: { xs: '0.7rem', sm: '0.8rem' } }}>
                    You
                  </Typography>
                </Avatar>
              )}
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
          }}
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      )}

      {/* Input Area */}
      <Paper
        elevation={0}
        sx={{
          mt: 2,
          p: { xs: 1.5, sm: 2 },
          background: 'rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(20px)',
          borderRadius: '20px',
          border: '1px solid rgba(255, 255, 255, 0.2)',
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            fullWidth
            multiline
            maxRows={1}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="メッセージを入力してください..."
            disabled={isLoading}
            size={isMobile ? "small" : "medium"}
            sx={{
              '& .MuiOutlinedInput-root': {
                background: 'rgba(255, 255, 255, 0.9)',
                borderRadius: '16px',
                transition: 'all 0.3s ease',
                minHeight: 'auto',
                '&:hover': {
                  background: 'rgba(255, 255, 255, 0.95)',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                },
                '&.Mui-focused': {
                  background: 'rgba(255, 255, 255, 1)',
                  boxShadow: '0 8px 24px rgba(99, 102, 241, 0.2)',
                },
                '& fieldset': {
                  borderColor: 'rgba(99, 102, 241, 0.3)',
                },
                '&:hover fieldset': {
                  borderColor: 'rgba(99, 102, 241, 0.5)',
                },
                '&.Mui-focused fieldset': {
                  borderColor: 'rgba(99, 102, 241, 0.8)',
                },
              },
              '& .MuiInputBase-input': {
                py: { xs: 1.25, sm: 1.5 },
                fontSize: { xs: '0.875rem', sm: '1rem' },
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
              px: { xs: 2, sm: 3 },
              py: { xs: 1, sm: 1.5 },
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              boxShadow: '0 8px 32px rgba(99, 102, 241, 0.3)',
              transition: 'all 0.3s ease',
              '&:hover': {
                background: 'linear-gradient(135deg, #5855eb 0%, #7c3aed 100%)',
                transform: 'translateY(-2px)',
                boxShadow: '0 12px 40px rgba(99, 102, 241, 0.4)',
              },
              '&:disabled': {
                background: 'rgba(255, 255, 255, 0.3)',
                color: 'rgba(255, 255, 255, 0.5)',
              },
            }}
          >
            <SendIcon fontSize={isMobile ? "small" : "medium"} />
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
};

export default ChatInterface;