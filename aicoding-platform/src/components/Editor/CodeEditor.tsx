import React, { useMemo } from 'react';
import { Box, Typography } from '@mui/material';

interface CodeEditorProps {
  content: string;
  language: string;
  fileName: string;
}

/** Simple syntax highlighting for code display */
const highlightCode = (code: string, language: string): React.ReactNode[] => {
  const lines = code.split('\n');

  const tokenizeLine = (line: string, lineIdx: number): React.ReactNode => {
    if (language === 'typescript' || language === 'javascript') {
      // Highlight TypeScript/JavaScript keywords
      const parts: React.ReactNode[] = [];
      let remaining = line;
      let key = 0;

      const patterns: [RegExp, string][] = [
        [/(\/\/.*)$/, '#6a9955'], // Comments
        [/(\/\*.*\*\/)/g, '#6a9955'],
        [/("(?:[^"\\]|\\.)*")/, '#ce9178'], // Strings
        [/('(?:[^'\\]|\\.)*')/, '#ce9178'],
        [/(`(?:[^`\\]|\\.)*`)/, '#ce9178'], // Template strings
        [/\b(import|export|from|default|const|let|var|function|return|if|else|for|while|class|interface|type|extends|implements|new|this|super|async|await|try|catch|throw|switch|case|break|continue|typeof|instanceof|void|null|undefined|true|false)\b/g, '#569cd6'], // Keywords
        [/\b([A-Z][a-zA-Z0-9]*)\b/g, '#4ec9b0'], // PascalCase - types
        [/\b([a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*[<(]))\b/g, '#dcdcaa'], // Function calls
        [/(\d+)/g, '#b5cea8'], // Numbers
        [/(\{|\}|\(|\)|\[|\]|;|,|:)/g, '#d4d4d4'], // Punctuation
        [/(<[^>]+>)/g, '#569cd6'], // JSX tags
      ];

      let chars = line.split('');
      while (remaining.length > 0) {
        let matched = false;
        for (const [pattern, color] of patterns) {
          const match = pattern.exec(line);
          if (match && match.index === line.length - remaining.length) {
            if (match.index > line.length - remaining.length) {
              // Text before match
              const before = line.slice(
                line.length - remaining.length,
                match.index
              );
              parts.push(
                <span key={key++} style={{ color: '#d4d4d4' }}>
                  {before}
                </span>
              );
            }
            parts.push(
              <span key={key++} style={{ color }}>
                {match[0]}
              </span>
            );
            remaining = line.slice(match.index + match[0].length);
            matched = true;
            break;
          }
        }
        if (!matched) {
          parts.push(
            <span key={key++} style={{ color: '#d4d4d4' }}>
              {remaining}
            </span>
          );
          break;
        }
      }

      return <span key={lineIdx}>{parts}</span>;
    }

    if (language === 'json') {
      // Simple JSON highlighting
      const jsonHighlighted = line
        .replace(/("(?:[^"\\]|\\.)*")\s*:/g, '<span style="color:#9cdcfe">$1</span>:')
        .replace(/:\s*("(?:[^"\\]|\\.)*")/g, ': <span style="color:#ce9178">$1</span>')
        .replace(/:\s*(\d+)/g, ': <span style="color:#b5cea8">$1</span>')
        .replace(/:\s*(true|false|null)/g, ': <span style="color:#569cd6">$1</span>');

      return (
        <span
          key={lineIdx}
          dangerouslySetInnerHTML={{ __html: jsonHighlighted }}
        />
      );
    }

    return (
      <span key={lineIdx} style={{ color: '#d4d4d4' }}>
        {line}
      </span>
    );
  };

  return lines.map((line, idx) => (
    <Box
      key={idx}
      className="flex"
      sx={{ height: 22, lineHeight: '22px', fontSize: 13 }}
    >
      {/* Line Number */}
      <Box
        className="flex-shrink-0 text-right select-none"
        sx={{
          width: 48,
          pr: 2,
          color: '#858585',
          fontSize: 12,
          fontFamily: '"Consolas", "Fira Code", "Cascadia Code", monospace',
          bgcolor: '#1e1e1e',
        }}
      >
        {idx + 1}
      </Box>
      {/* Code Content */}
      <Box
        className="flex-1 pl-2"
        sx={{
          fontFamily: '"Consolas", "Fira Code", "Cascadia Code", monospace',
          whiteSpace: 'pre',
        }}
      >
        {tokenizeLine(line, idx)}
      </Box>
    </Box>
  ));
};

const CodeEditor: React.FC<CodeEditorProps> = ({ content, language, fileName }) => {
  const highlightedContent = useMemo(
    () => highlightCode(content, language),
    [content, language]
  );

  const extension = fileName.split('.').pop() || '';

  return (
    <Box className="flex flex-col h-full" sx={{ bgcolor: '#1e1e1e' }}>
      {/* File info bar */}
      <Box
        className="flex items-center px-4 h-8 flex-shrink-0"
        sx={{ bgcolor: '#1e1e1e', borderBottom: '1px solid #333' }}
      >
        <Box className="flex items-center gap-2">
          <Typography sx={{ fontSize: 12, color: '#999' }}>
            {fileName}
          </Typography>
          <Box
            sx={{
              px: 1,
              py: 0.2,
              borderRadius: 1,
              bgcolor: '#333',
              fontSize: 10,
              color: '#999',
            }}
          >
            {extension.toUpperCase()}
          </Box>
        </Box>
      </Box>

      {/* Code area */}
      <Box
        className="flex-1 overflow-auto"
        sx={{ bgcolor: '#1e1e1e' }}
      >
        <Box className="py-2">
          {highlightedContent}
        </Box>
      </Box>
    </Box>
  );
};

export default CodeEditor;
