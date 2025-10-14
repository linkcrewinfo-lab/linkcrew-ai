import React, { useState, useEffect } from 'react';
import { Box, Typography } from '@mui/material';

const DigitalHeader: React.FC = () => {
  const [displayText, setDisplayText] = useState('');
  const [showCursor, setShowCursor] = useState(true);
  const [bootComplete, setBootComplete] = useState(false);
  const fullText = 'LiNKCREW-AI';

  useEffect(() => {
    // Cursor blink effect
    const cursorInterval = setInterval(() => {
      setShowCursor((prev) => !prev);
    }, 500);

    // Boot sequence
    let currentIndex = 0;
    const bootInterval = setInterval(() => {
      if (currentIndex <= fullText.length) {
        setDisplayText(fullText.slice(0, currentIndex));
        currentIndex++;
      } else {
        clearInterval(bootInterval);
        setBootComplete(true);
      }
    }, 150);

    return () => {
      clearInterval(cursorInterval);
      clearInterval(bootInterval);
    };
  }, []);

  return (
    <Box
      sx={{
        mb: 2,
        p: { xs: 2, sm: 3 },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Scanline effect */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 2px)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Boot sequence line */}
      {!bootComplete && (
        <Typography
          sx={{
            fontFamily: '"Share Tech Mono", monospace',
            fontSize: { xs: '0.7rem', sm: '0.8rem' },
            color: '#00ff41',
            mb: 1,
            textShadow: '0 0 10px #00ff41',
            opacity: 0.7,
            letterSpacing: '0.1em',
          }}
        >
          {'> INITIALIZING SYSTEM...'}
        </Typography>
      )}

      {/* Main title */}
      <Box
        sx={{
          position: 'relative',
          display: 'inline-block',
        }}
      >
        <Typography
          sx={{
            fontFamily: '"Orbitron", sans-serif',
            fontSize: { xs: '1.8rem', sm: '2.5rem', md: '3rem' },
            fontWeight: 900,
            color: '#ffffff',
            textShadow: `
              0 0 10px rgba(99, 102, 241, 0.8),
              0 0 20px rgba(99, 102, 241, 0.6),
              0 0 30px rgba(99, 102, 241, 0.4),
              0 0 40px rgba(99, 102, 241, 0.2)
            `,
            letterSpacing: { xs: '0.15em', sm: '0.2em' },
            position: 'relative',
            zIndex: 2,
            // Glitch effect animation
            animation: bootComplete ? 'none' : 'glitch 0.3s infinite',
            '@keyframes glitch': {
              '0%, 100%': {
                transform: 'translate(0)',
              },
              '20%': {
                transform: 'translate(-2px, 2px)',
              },
              '40%': {
                transform: 'translate(-2px, -2px)',
              },
              '60%': {
                transform: 'translate(2px, 2px)',
              },
              '80%': {
                transform: 'translate(2px, -2px)',
              },
            },
            // Fade in animation
            opacity: bootComplete ? 1 : 0.8,
            transition: 'opacity 0.3s ease',
          }}
        >
          {displayText}
          {!bootComplete && showCursor && (
            <Box
              component="span"
              sx={{
                borderRight: '3px solid #00ff41',
                animation: 'blink 1s step-end infinite',
                '@keyframes blink': {
                  '0%, 100%': { opacity: 1 },
                  '50%': { opacity: 0 },
                },
              }}
            />
          )}
        </Typography>

        {/* Glow effect layers */}
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '120%',
            height: '120%',
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.3) 0%, transparent 70%)',
            filter: 'blur(20px)',
            zIndex: 0,
            animation: 'pulse 2s ease-in-out infinite',
            '@keyframes pulse': {
              '0%, 100%': {
                opacity: 0.5,
                transform: 'translate(-50%, -50%) scale(1)',
              },
              '50%': {
                opacity: 0.8,
                transform: 'translate(-50%, -50%) scale(1.1)',
              },
            },
          }}
        />
      </Box>

      {/* Status line */}
      {bootComplete && (
        <Typography
          sx={{
            fontFamily: '"Share Tech Mono", monospace',
            fontSize: { xs: '0.65rem', sm: '0.75rem' },
            color: '#00ff41',
            mt: 1,
            textShadow: '0 0 5px #00ff41',
            opacity: 0.8,
            letterSpacing: '0.1em',
            animation: 'fadeIn 0.5s ease-in',
            '@keyframes fadeIn': {
              from: { opacity: 0 },
              to: { opacity: 0.8 },
            },
          }}
        >
          {'[SYSTEM ONLINE] - READY FOR QUERIES'}
        </Typography>
      )}

      {/* Decorative elements */}
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          mt: 1,
          opacity: bootComplete ? 1 : 0,
          transition: 'opacity 0.5s ease',
        }}
      >
        {[0, 1, 2].map((i) => (
          <Box
            key={i}
            sx={{
              width: { xs: 6, sm: 8 },
              height: { xs: 6, sm: 8 },
              borderRadius: '50%',
              backgroundColor: '#00ff41',
              boxShadow: '0 0 10px #00ff41',
              animation: `blink 1.5s ease-in-out ${i * 0.3}s infinite`,
              '@keyframes blink': {
                '0%, 100%': { opacity: 1 },
                '50%': { opacity: 0.3 },
              },
            }}
          />
        ))}
      </Box>

      {/* Grid lines decoration */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          height: '100%',
          background: `
            linear-gradient(90deg, rgba(99, 102, 241, 0.1) 1px, transparent 1px),
            linear-gradient(0deg, rgba(99, 102, 241, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px',
          opacity: 0.3,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
    </Box>
  );
};

export default DigitalHeader;
