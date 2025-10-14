import React from 'react';
import { Box, Typography, Link, Divider, Paper, Chip } from '@mui/material';
import { styled, useTheme } from '@mui/material/styles';

interface MarkdownRendererProps {
  content: string;
}

const StyledMarkdownContainer = styled(Box)(({ theme }) => ({
  color: 'white',
  fontFamily: '"Share Tech Mono", monospace',
  '& *:first-child': {
    marginTop: 0,
  },
  '& *:last-child': {
    marginBottom: 0,
  },
  '& h1': {
    fontSize: '1.25rem',
    fontWeight: 700,
    color: 'white',
    marginTop: theme.spacing(1.5),
    marginBottom: theme.spacing(1),
    borderBottom: `1px solid rgba(255, 255, 255, 0.3)`,
    paddingBottom: theme.spacing(0.5),
    [theme.breakpoints.down('md')]: {
      fontSize: '1.125rem',
      marginTop: theme.spacing(1.2),
      marginBottom: theme.spacing(0.8),
    },
  },
  '& h2': {
    fontSize: '1.15rem',
    fontWeight: 600,
    color: 'white',
    marginTop: theme.spacing(1.5),
    marginBottom: theme.spacing(0.75),
    [theme.breakpoints.down('md')]: {
      fontSize: '1.0625rem',
      marginTop: theme.spacing(1.2),
      marginBottom: theme.spacing(0.6),
    },
  },
  '& h3': {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: 'white',
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(0.5),
    [theme.breakpoints.down('md')]: {
      fontSize: '1rem',
      marginTop: theme.spacing(0.8),
      marginBottom: theme.spacing(0.4),
    },
  },
  '& h4, & h5, & h6': {
    fontSize: '1rem',
    fontWeight: 600,
    color: 'white',
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(0.5),
    [theme.breakpoints.down('md')]: {
      fontSize: '0.9375rem',
      marginTop: theme.spacing(0.8),
      marginBottom: theme.spacing(0.4),
    },
  },
  '& p': {
    marginBottom: theme.spacing(0.75),
    lineHeight: 1.6,
    fontSize: '1rem',
    [theme.breakpoints.down('md')]: {
      fontSize: '0.875rem',
      lineHeight: 1.7,
    },
  },
  '& ul, & ol': {
    marginBottom: theme.spacing(0.75),
    paddingLeft: theme.spacing(2.5),
    [theme.breakpoints.down('md')]: {
      paddingLeft: theme.spacing(2),
      marginBottom: theme.spacing(0.6),
    },
  },
  '& li': {
    marginBottom: theme.spacing(0.25),
    lineHeight: 1.5,
    fontSize: '1rem',
    [theme.breakpoints.down('md')]: {
      fontSize: '0.875rem',
      lineHeight: 1.6,
      marginBottom: theme.spacing(0.2),
    },
  },
  '& blockquote': {
    borderLeft: `3px solid rgba(255, 255, 255, 0.5)`,
    paddingLeft: theme.spacing(1.5),
    paddingTop: theme.spacing(0.5),
    paddingBottom: theme.spacing(0.5),
    margin: theme.spacing(1, 0),
    fontStyle: 'italic',
    color: 'rgba(255, 255, 255, 0.9)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: theme.spacing(0, 0.5, 0.5, 0),
    fontSize: '1rem',
    [theme.breakpoints.down('md')]: {
      paddingLeft: theme.spacing(1),
      margin: theme.spacing(0.8, 0),
      fontSize: '0.875rem',
      borderLeftWidth: '2px',
    },
  },
  '& code': {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: theme.spacing(0.2, 0.4),
    borderRadius: theme.spacing(0.4),
    fontSize: '0.875em',
    fontFamily: '"Fira Code", "Consolas", "Monaco", monospace',
    color: 'white',
    [theme.breakpoints.down('md')]: {
      fontSize: '0.8125em',
      padding: theme.spacing(0.15, 0.3),
      borderRadius: theme.spacing(0.3),
    },
  },
  '& pre': {
    margin: theme.spacing(0.75, 0),
    borderRadius: theme.spacing(0.75),
    overflow: 'auto',
    overflowX: 'auto',
    maxWidth: '100%',
    fontSize: '0.875rem',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    padding: theme.spacing(1.5),
    color: 'white',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    [theme.breakpoints.down('md')]: {
      fontSize: '0.8125rem',
      padding: theme.spacing(1),
      borderRadius: theme.spacing(0.5),
      margin: theme.spacing(0.6, 0),
    },
  },
  '& pre code': {
    backgroundColor: 'transparent',
    padding: 0,
    color: 'inherit',
    fontSize: 'inherit',
    fontFamily: 'inherit',
  },
  '& table': {
    width: '100%',
    maxWidth: '100%',
    borderCollapse: 'collapse',
    margin: theme.spacing(1, 0),
    fontSize: '0.9rem',
    display: 'block',
    overflowX: 'auto',
    [theme.breakpoints.down('md')]: {
      fontSize: '0.8125rem',
      margin: theme.spacing(0.8, 0),
    },
  },
  '& th, & td': {
    border: `1px solid ${theme.palette.divider}`,
    padding: theme.spacing(0.75),
    textAlign: 'left',
    [theme.breakpoints.down('md')]: {
      padding: theme.spacing(0.5),
    },
  },
  '& th': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    fontWeight: 600,
    color: 'white',
  },
  '& hr': {
    border: 'none',
    borderTop: `1px solid ${theme.palette.divider}`,
    margin: theme.spacing(1.5, 0),
  },
  '& strong': {
    fontWeight: 600,
    color: 'white',
  },
  '& em': {
    fontStyle: 'italic',
    color: 'rgba(255, 255, 255, 0.9)',
  },
}));

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const theme = useTheme();

  // 社内情報と一般回答のタグを検出して分離
  const parseContentWithTags = (text: string) => {
    const isInternalInfo = text.includes('**[LiNKCREW-knowledge]**');
    const isGeneralInfo = text.includes('**[一般回答]**');

    let cleanContent = text;
    let responseType = null;

    if (isInternalInfo) {
      cleanContent = text.replace('**[LiNKCREW-knowledge]**\n\n', '');
      responseType = 'internal';
    } else if (isGeneralInfo) {
      cleanContent = text.replace('**[一般回答]**\n\n', '');
      responseType = 'general';
    }

    return { cleanContent, responseType };
  };

  const { cleanContent, responseType } = parseContentWithTags(content);

  // シンプルなマークダウン解析（改良版）
  const parseMarkdown = (text: string) => {
    const lines = text.split('\n');
    const result: React.ReactNode[] = [];
    let currentParagraph: string[] = [];
    let inCodeBlock = false;
    let codeLines: string[] = [];
    let key = 0;

    const flushParagraph = () => {
      if (currentParagraph.length > 0) {
        result.push(
          <Typography key={key++} variant="body1" sx={{ mb: 1 }}>
            {formatInlineElements(currentParagraph.join(' '))}
          </Typography>
        );
        currentParagraph = [];
      }
    };

    const formatInlineElements = (text: string): React.ReactNode[] => {
      const parts: React.ReactNode[] = [];
      let lastIndex = 0;
      let partKey = 0;

      // **太字** の処理
      text.replace(/\*\*(.*?)\*\*/g, (match, content, index) => {
        if (index > lastIndex) {
          parts.push(text.slice(lastIndex, index));
        }
        parts.push(<strong key={partKey++}>{content}</strong>);
        lastIndex = index + match.length;
        return match;
      });

      // `コード` の処理
      text.replace(/`(.*?)`/g, (match, content, index) => {
        if (index > lastIndex) {
          parts.push(text.slice(lastIndex, index));
        }
        parts.push(
          <Box component="code" key={partKey++} sx={{
            backgroundColor: 'rgba(0, 0, 0, 0.06)',
            padding: '2px 4px',
            borderRadius: '3px',
            fontSize: '0.875em',
            fontFamily: 'monospace'
          }}>
            {content}
          </Box>
        );
        lastIndex = index + match.length;
        return match;
      });

      if (lastIndex < text.length) {
        parts.push(text.slice(lastIndex));
      }

      return parts.length > 0 ? parts : [text];
    };

    lines.forEach(line => {
      // コードブロックの処理
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          result.push(
            <Paper key={key++} elevation={1} sx={{
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
              color: 'white',
              padding: 2,
              borderRadius: 1,
              overflow: 'auto',
              overflowX: 'auto',
              maxWidth: '100%',
              fontSize: '0.875rem',
              fontFamily: 'monospace',
              my: 1,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              [theme.breakpoints.down('md')]: {
                fontSize: '0.8125rem',
                padding: 1,
                borderRadius: 0.5,
                my: 0.8,
              },
            }}>
              {codeLines.join('\n')}
            </Paper>
          );
          codeLines = [];
          inCodeBlock = false;
        } else {
          flushParagraph();
          inCodeBlock = true;
        }
        return;
      }

      if (inCodeBlock) {
        codeLines.push(line);
        return;
      }

      // 見出しの処理
      if (line.startsWith('### ')) {
        flushParagraph();
        result.push(
          <Typography key={key++} variant="h6" sx={{ mt: 2, mb: 1, fontWeight: 600 }}>
            {line.slice(4)}
          </Typography>
        );
      } else if (line.startsWith('## ')) {
        flushParagraph();
        result.push(
          <Typography key={key++} variant="h5" sx={{ mt: 2, mb: 1, fontWeight: 600 }}>
            {line.slice(3)}
          </Typography>
        );
      } else if (line.startsWith('# ')) {
        flushParagraph();
        result.push(
          <Typography key={key++} variant="h4" sx={{ mt: 2, mb: 1, fontWeight: 700, borderBottom: '1px solid', borderColor: 'divider', pb: 0.5 }}>
            {line.slice(2)}
          </Typography>
        );
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        flushParagraph();
        result.push(
          <Box key={key++} sx={{
            display: 'flex',
            alignItems: 'flex-start',
            mb: 0.5,
            [theme.breakpoints.down('md')]: {
              mb: 0.3,
            },
          }}>
            <Typography variant="body1" sx={{
              mr: 1,
              [theme.breakpoints.down('md')]: {
                mr: 0.75,
                fontSize: '0.875rem',
              },
            }}>•</Typography>
            <Typography variant="body1" sx={{
              [theme.breakpoints.down('md')]: {
                fontSize: '0.875rem',
                lineHeight: 1.6,
              },
            }}>{formatInlineElements(line.slice(2))}</Typography>
          </Box>
        );
      } else if (line.match(/^\d+\. /)) {
        // 番号付きリストの処理
        flushParagraph();
        const match = line.match(/^(\d+)\. (.*)$/);
        if (match) {
          result.push(
            <Box key={key++} sx={{
              display: 'flex',
              alignItems: 'flex-start',
              mb: 0.5,
              [theme.breakpoints.down('md')]: {
                mb: 0.3,
              },
            }}>
              <Typography variant="body1" sx={{
                mr: 1,
                fontWeight: 600,
                [theme.breakpoints.down('md')]: {
                  mr: 0.75,
                  fontSize: '0.875rem',
                },
              }}>{match[1]}.</Typography>
              <Typography variant="body1" sx={{
                [theme.breakpoints.down('md')]: {
                  fontSize: '0.875rem',
                  lineHeight: 1.6,
                },
              }}>{formatInlineElements(match[2])}</Typography>
            </Box>
          );
        }
      } else if (line.trim() === '') {
        flushParagraph();
      } else {
        currentParagraph.push(line);
      }
    });

    flushParagraph();
    return result;
  };

  return (
    <StyledMarkdownContainer>
      {parseMarkdown(cleanContent)}
    </StyledMarkdownContainer>
  );
};

export default MarkdownRenderer;