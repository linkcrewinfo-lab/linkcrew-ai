import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, useMediaQuery, useTheme } from '@mui/material';

// Move lines outside component to prevent re-creation
const TERMINAL_LINES = [
  '> ニューラルインターフェース起動完了',
  '> ユーザー入力待機中...',
  '',
  '本日はどのようなご用件でしょうか？',
];

const WelcomeScreen: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [displayedLines, setDisplayedLines] = useState<string[]>([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    // Cursor blink
    const cursorInterval = setInterval(() => {
      setShowCursor((prev) => !prev);
    }, 500);

    return () => clearInterval(cursorInterval);
  }, []);

  useEffect(() => {
    if (currentLineIndex >= TERMINAL_LINES.length) return;

    const currentLine = TERMINAL_LINES[currentLineIndex];

    if (currentCharIndex < currentLine.length) {
      const timeout = setTimeout(() => {
        setDisplayedLines((prev) => {
          const newLines = [...prev];
          // Fill any gaps with empty strings to prevent undefined
          while (newLines.length <= currentLineIndex) {
            newLines.push('');
          }
          newLines[currentLineIndex] = currentLine.slice(0, currentCharIndex + 1);
          return newLines;
        });
        setCurrentCharIndex((prev) => prev + 1);
      }, 50);

      return () => clearTimeout(timeout);
    } else {
      // Move to next line
      const timeout = setTimeout(() => {
        setCurrentLineIndex((prev) => prev + 1);
        setCurrentCharIndex(0);
      }, 400);

      return () => clearTimeout(timeout);
    }
  }, [currentCharIndex, currentLineIndex]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        color: 'white',
        py: { xs: 4, sm: 6 },
        position: 'relative',
        width: '100%',
        height: '100%',
      }}
    >
      {/* Holographic grid background */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '400px',
          height: '400px',
          background: `
            repeating-linear-gradient(
              0deg,
              rgba(99, 102, 241, 0.1) 0px,
              rgba(99, 102, 241, 0.1) 2px,
              transparent 2px,
              transparent 20px
            ),
            repeating-linear-gradient(
              90deg,
              rgba(99, 102, 241, 0.1) 0px,
              rgba(99, 102, 241, 0.1) 2px,
              transparent 2px,
              transparent 20px
            )
          `,
          opacity: 0.3,
          animation: 'gridPulse 3s ease-in-out infinite',
          '@keyframes gridPulse': {
            '0%, 100%': {
              opacity: 0.2,
              transform: 'translate(-50%, -50%) scale(1)',
            },
            '50%': {
              opacity: 0.4,
              transform: 'translate(-50%, -50%) scale(1.05)',
            },
          },
        }}
      />

      {/* Circular scanning effect */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '250px',
          height: '250px',
          borderRadius: '50%',
          border: '2px solid rgba(0, 255, 65, 0.3)',
          animation: 'scan 4s linear infinite',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '100%',
            height: '2px',
            background: 'linear-gradient(90deg, transparent, #00ff41, transparent)',
            transformOrigin: 'left center',
            animation: 'radar 4s linear infinite',
          },
          '@keyframes scan': {
            '0%, 100%': {
              transform: 'translate(-50%, -50%) scale(1)',
              opacity: 0.5,
            },
            '50%': {
              transform: 'translate(-50%, -50%) scale(1.2)',
              opacity: 0.2,
            },
          },
          '@keyframes radar': {
            '0%': {
              transform: 'translate(-50%, -50%) rotate(0deg)',
            },
            '100%': {
              transform: 'translate(-50%, -50%) rotate(360deg)',
            },
          },
        }}
      />

      {/* Center glowing orb */}
      <Box
        sx={{
          width: { xs: 80, sm: 100 },
          height: { xs: 80, sm: 100 },
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.8) 0%, rgba(139, 92, 246, 0.4) 50%, transparent 70%)',
          boxShadow: `
            0 0 30px rgba(99, 102, 241, 0.8),
            0 0 60px rgba(99, 102, 241, 0.5),
            0 0 90px rgba(99, 102, 241, 0.3)
          `,
          animation: 'pulse 2s ease-in-out infinite',
          mb: 4,
          position: 'relative',
          zIndex: 2,
          '@keyframes pulse': {
            '0%, 100%': {
              transform: 'scale(1)',
              opacity: 0.8,
            },
            '50%': {
              transform: 'scale(1.1)',
              opacity: 1,
            },
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            border: '2px solid rgba(99, 102, 241, 0.5)',
            animation: 'ripple 2s ease-out infinite',
          },
          '@keyframes ripple': {
            '0%': {
              width: '100%',
              height: '100%',
              opacity: 1,
            },
            '100%': {
              width: '200%',
              height: '200%',
              opacity: 0,
            },
          },
        }}
      />

      {/* Terminal-style text output */}
      <Box
        sx={{
          maxWidth: { xs: '90%', sm: '600px' },
          textAlign: 'left',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {displayedLines.map((line, index) => {
          // Skip undefined or null lines
          if (line === undefined || line === null) {
            return null;
          }

          // Handle empty lines as spacing
          if (line === '') {
            return <Box key={index} sx={{ height: { xs: 16, sm: 24 } }} />;
          }

          return (
            <Typography
              key={index}
              sx={{
                fontFamily: line.startsWith('>') ? '"Share Tech Mono", monospace' : '"Orbitron", sans-serif',
                fontSize: line.startsWith('>')
                  ? { xs: '0.75rem', sm: '0.85rem' }
                  : { xs: '1.2rem', sm: '1.5rem', md: '1.8rem' },
                color: line.startsWith('>') ? '#00ff41' : '#ffffff',
                textShadow: line.startsWith('>')
                  ? '0 0 10px #00ff41'
                  : `
                    0 0 10px rgba(99, 102, 241, 0.8),
                    0 0 20px rgba(99, 102, 241, 0.5)
                  `,
                mb: 0.5,
                fontWeight: line.startsWith('>') ? 400 : 700,
                letterSpacing: line.startsWith('>') ? '0.05em' : '0.1em',
                opacity: 0,
                animation: 'fadeIn 0.3s ease-in forwards',
                animationDelay: `${index * 0.1}s`,
                '@keyframes fadeIn': {
                  from: { opacity: 0 },
                  to: { opacity: 1 },
                },
              }}
            >
              {line}
              {index === currentLineIndex && showCursor && currentLineIndex < TERMINAL_LINES.length && (
                <Box
                  component="span"
                  sx={{
                    borderRight: '2px solid #00ff41',
                    marginLeft: '2px',
                    animation: 'blink 1s step-end infinite',
                    '@keyframes blink': {
                      '0%, 100%': { opacity: 1 },
                      '50%': { opacity: 0 },
                    },
                  }}
                />
              )}
            </Typography>
          );
        })}
      </Box>

      {/* Particle effect */}
      <Box
        sx={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        {[...Array(8)].map((_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              width: '4px',
              height: '4px',
              borderRadius: '50%',
              background: 'rgba(99, 102, 241, 0.6)',
              boxShadow: '0 0 10px rgba(99, 102, 241, 0.8)',
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animation: `float ${3 + Math.random() * 2}s ease-in-out ${Math.random() * 2}s infinite`,
              '@keyframes float': {
                '0%, 100%': {
                  transform: 'translate(0, 0)',
                  opacity: 0,
                },
                '50%': {
                  transform: `translate(${(Math.random() - 0.5) * 50}px, ${(Math.random() - 0.5) * 50}px)`,
                  opacity: 1,
                },
              },
            }}
          />
        ))}
      </Box>

      {/* Status indicators */}
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          mt: 3,
          position: 'relative',
          zIndex: 2,
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <Box
            key={i}
            sx={{
              width: { xs: 2, sm: 3 },
              height: { xs: 12, sm: 16 },
              backgroundColor: '#00ff41',
              boxShadow: '0 0 10px #00ff41',
              animation: `statusBlink 1.5s ease-in-out ${i * 0.2}s infinite`,
              '@keyframes statusBlink': {
                '0%, 100%': {
                  opacity: 0.3,
                  height: '12px',
                },
                '50%': {
                  opacity: 1,
                  height: '20px',
                },
              },
            }}
          />
        ))}
      </Box>
    </Box>
  );
};

export default WelcomeScreen;
