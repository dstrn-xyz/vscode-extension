/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

function isEscapedAt(text, index) {
  let backslashes = 0;
  let pos = index - 1;
  while (pos >= 0 && text[pos] === '\\') {
    backslashes++;
    pos--;
  }
  return backslashes % 2 === 1;
}

function stripJsComments(source) {
  let out = '';
  let inQuote = '';

  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    const next = source[i + 1];

    if (inQuote) {
      out += c;
      if (c === inQuote && !isEscapedAt(source, i)) inQuote = '';
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      inQuote = c;
      out += c;
      continue;
    }

    if (c === '/' && next === '/') {
      const nl = source.indexOf('\n', i + 2);
      if (nl === -1) break;
      i = nl - 1;
      continue;
    }

    if (c === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const sliceEnd = end === -1 ? source.length : end + 2;
      const newlineCount = source.slice(i, sliceEnd).split('\n').length - 1;
      if (newlineCount > 0) out += '\n'.repeat(newlineCount);
      if (end === -1) break;
      i = end + 1;
      continue;
    }

    out += c;
  }

  return out;
}

function findMatchingDelimiter(text, openIndex, openChar = '(', closeChar = ')') {
  if (openIndex < 0 || openIndex >= text.length || text[openIndex] !== openChar) {
    return -1;
  }

  let depth = 0;
  let inQuote = '';

  for (let i = openIndex; i < text.length; i++) {
    const c = text[i];
    if (inQuote) {
      if (c === inQuote && !isEscapedAt(text, i)) {
        inQuote = '';
      }
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      inQuote = c;
      continue;
    }

    if (c === openChar) {
      depth++;
    } else if (c === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
  }

  return -1;
}

function scanDelimiterInLine(line, colStart, openChar, closeChar, state) {
  for (let j = colStart; j < line.length; j++) {
    const c = line[j];
    if (state.inQuote) {
      if (c === state.inQuote && !isEscapedAt(line, j)) state.inQuote = '';
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      state.inQuote = c;
      continue;
    }

    if (c === openChar) {
      state.depth++;
    } else if (c === closeChar) {
      state.depth--;
      if (state.depth === 0) return j;
    }
  }

  return -1;
}

function findMatchingDelimiterAcrossLines(lines, startLine, openCol, openChar = '(', closeChar = ')') {
  const state = { depth: 0, inQuote: '' };

  for (let lineIdx = startLine; lineIdx < lines.length; lineIdx++) {
    const colStart = lineIdx === startLine ? openCol : 0;
    const closeCol = scanDelimiterInLine(lines[lineIdx], colStart, openChar, closeChar, state);
    if (closeCol !== -1) return { line: lineIdx, col: closeCol };
  }

  return null;
}

function readDocumentLinesFrom(document, startLine, stopAtScriptEnd = false, firstLineMinCol = 0) {
  const lineCount = typeof document.lineCount === 'number' ? document.lineCount : startLine + 1;
  const lines = [];
  for (let i = startLine; i < lineCount; i++) {
    const line = document.lineAt(i).text;
    const minCol = i === startLine ? firstLineMinCol : 0;
    const closeOffset = stopAtScriptEnd ? line.slice(minCol).search(/<\/script>/i) : -1;
    if (closeOffset !== -1) {
      lines.push(line.slice(0, minCol + closeOffset));
      break;
    }
    lines.push(line);
  }
  return lines;
}

function extractCallFromDocument(document, diagRange, regex) {
  const startLine = diagRange.start.line;
  const lines = readDocumentLinesFrom(document, startLine);

  const firstLine = lines[0];
  const targetCol = diagRange.start.character;
  regex.lastIndex = 0;
  let match;

  while ((match = regex.exec(firstLine)) !== null) {
    const startCol = match.index;
    const openParen = firstLine.indexOf('(', startCol);
    if (openParen === -1) continue;

    const closing = findMatchingDelimiterAcrossLines(lines, 0, openParen, '(', ')');
    if (!closing) continue;

    const endCol = closing.col + 1;
    const endLine = startLine + closing.line;
    const matchesTarget = targetCol === startCol ||
      (targetCol >= startCol && (closing.line > 0 || targetCol < endCol));
    if (!matchesTarget) continue;

    const args = extractSliceAcrossLines(lines, 0, openParen + 1, closing.line, closing.col).trim();
    return {
      match,
      target: match[1] || '',
      args,
      startLine,
      startCol,
      endLine,
      endCol
    };
  }

  return null;
}

function extractSliceAcrossLines(lines, startLine, startCol, endLine, endCol) {
  if (startLine === endLine) {
    return lines[startLine].slice(startCol, endCol);
  }
  const parts = [lines[startLine].slice(startCol)];
  for (let i = startLine + 1; i < endLine; i++) {
    parts.push(lines[i]);
  }
  parts.push(lines[endLine].slice(0, endCol));
  return parts.join('\n');
}

function splitTopLevel(str, delimiter = ',') {
  const parts = [];
  let start = 0;
  let inQuote = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  let braceDepth = 0;

  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (inQuote) {
      if (c === inQuote && !isEscapedAt(str, i)) inQuote = '';
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      inQuote = c;
      continue;
    }

    if (c === '(') parenDepth++;
    else if (c === ')' && parenDepth > 0) parenDepth--;
    else if (c === '[') bracketDepth++;
    else if (c === ']' && bracketDepth > 0) bracketDepth--;
    else if (c === '{') braceDepth++;
    else if (c === '}' && braceDepth > 0) braceDepth--;
    else if (c === delimiter && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
      parts.push(str.slice(start, i).trim());
      start = i + 1;
    }
  }

  if (start < str.length) {
    parts.push(str.slice(start).trim());
  }

  return parts;
}

function splitTopLevelArgs(argsStr) {
  if (!argsStr || !argsStr.trim()) return [];
  return splitTopLevel(argsStr, ',');
}

function splitConcatenation(str) {
  return splitTopLevel(str, '+');
}

function isStaticStringLiteral(str) {
  const trimmed = str.trim().replace(/;$/, '').trim();
  if (/^'([^'\\]|\\.)*'$/.test(trimmed)) return true;
  if (/^"([^"\\]|\\.)*"$/.test(trimmed)) return true;
  if (/^`([^`\\]|\\.)*`$/.test(trimmed) && !trimmed.includes('${')) return true;
  return false;
}

function isWrappedInCall(expr, fnName) {
  const trimmed = stripJsComments(expr).trim();
  const prefix = `${fnName}(`;
  if (!trimmed.startsWith(prefix) || !trimmed.endsWith(')')) return false;
  return findMatchingDelimiter(trimmed, fnName.length, '(', ')') === trimmed.length - 1;
}

const SANITIZING_FUNCTIONS = ['escapeHtml', 'escapeJs', 'Number', 'parseInt', 'parseFloat'];

function isSanitizedExpression(expr) {
  const trimmed = stripJsComments(expr).trim();
  if (!trimmed) return true;
  if (SANITIZING_FUNCTIONS.some(fn => isWrappedInCall(trimmed, fn))) return true;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return true;
  return trimmed === 'true' || trimmed === 'false' || trimmed === 'null';
}

function scanTemplateInterpolations(templateStr) {
  const slices = [];
  let i = 0;

  while (i < templateStr.length) {
    const start = templateStr.indexOf('${', i);
    if (start === -1) break;

    if (isEscapedAt(templateStr, start)) {
      i = start + 2;
      continue;
    }

    const closeIdx = findTemplateInterpolationClose(templateStr, start + 2);
    if (closeIdx === -1) break;

    slices.push({
      start: start + 2,
      end: closeIdx,
      expr: templateStr.slice(start + 2, closeIdx).trim()
    });
    i = closeIdx + 1;
  }

  return slices;
}

function findTemplateInterpolationClose(templateStr, startIdx) {
  let depth = 1;
  let inQuote = '';

  for (let j = startIdx; j < templateStr.length; j++) {
    const c = templateStr[j];
    if (inQuote) {
      if (c === inQuote && !isEscapedAt(templateStr, j)) inQuote = '';
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      inQuote = c;
      continue;
    }

    if (c === '{') {
      depth++;
    } else if (c === '}') {
      depth--;
      if (depth === 0) return j;
    }
  }

  return -1;
}

function isTemplateLiteralSanitized(templateStr) {
  const slices = scanTemplateInterpolations(templateStr);
  if (slices.length === 0) return true;
  return slices.every(slice => isSanitizedExpression(slice.expr));
}

function isClosedTemplateLiteral(str) {
  if (str.length < 2 || !str.startsWith('`') || !str.endsWith('`')) return false;
  for (let i = 1; i < str.length; i++) {
    const c = str[i];
    if (c === '`' && !isEscapedAt(str, i)) {
      return i === str.length - 1;
    }
    if (c === '$' && str[i + 1] === '{' && !isEscapedAt(str, i)) {
      const closeIdx = findTemplateInterpolationClose(str, i + 2);
      if (closeIdx === -1) return false;
      i = closeIdx;
    }
  }
  return false;
}

function isConcatenationSanitized(concatStr) {
  const parts = splitConcatenation(concatStr);
  return parts.every(part => {
    const trimmed = part.trim();
    if (isClosedTemplateLiteral(trimmed)) {
      return isTemplateLiteralSanitized(trimmed);
    }
    return isStaticStringLiteral(trimmed) || isSanitizedExpression(trimmed);
  });
}

function isSafeHtmlAssignment(rhs) {
  const trimmed = rhs.trim().replace(/;$/, '').trim();
  if (splitConcatenation(trimmed).length > 1) {
    return isConcatenationSanitized(trimmed);
  }
  if (isStaticStringLiteral(trimmed)) return true;
  if (isSanitizedExpression(trimmed)) return true;
  if (isClosedTemplateLiteral(trimmed)) {
    return isTemplateLiteralSanitized(trimmed);
  }
  return false;
}

function wrapTemplateInterpolations(templateStr, wrapperFn) {
  const slices = scanTemplateInterpolations(templateStr);
  if (slices.length === 0) return templateStr;

  let result = '';
  let cursor = 0;

  for (const slice of slices) {
    result += templateStr.slice(cursor, slice.start);
    result += wrapperFn(slice.expr);
    cursor = slice.end;
  }

  result += templateStr.slice(cursor);
  return result;
}

function extractAssignmentDetails(linesOrLine, lineIndex, matchIndex, matchLength, target, op) {
  const lines = Array.isArray(linesOrLine) ? linesOrLine : [linesOrLine];
  const startLine = Array.isArray(linesOrLine) ? lineIndex : 0;
  const rhsStart = matchIndex + matchLength;
  const end = findAssignmentEndAcrossLines(lines, startLine, rhsStart);
  const trimmedRhs = extractSliceAcrossLines(lines, startLine, rhsStart, end.endLine, end.endCol).trim();
  if (!trimmedRhs) return null;

  return {
    target,
    op,
    rhs: trimmedRhs,
    startLine,
    startCol: matchIndex,
    endLine: end.endLine,
    endCol: end.endCol
  };
}

function extractAssignmentFromDocument(document, diagRange, regex) {
  const startLine = diagRange.start.line;
  const isTemplate = document.languageId === 'dstrn' ||
    Boolean(document.uri && document.uri.fsPath && document.uri.fsPath.endsWith('.d'));
  const lines = readDocumentLinesFrom(document, startLine, isTemplate, diagRange.start.character);

  regex.lastIndex = 0;
  let match;
  while ((match = regex.exec(lines[0])) !== null) {
    if (match.index !== diagRange.start.character) continue;
    const details = extractAssignmentDetails(lines, 0, match.index, match[0].length, match[1], match[2]);
    if (!details) return null;

    details.startLine = startLine;
    details.endLine += startLine;
    return details;
  }
  return null;
}

function scanAssignmentEndInLine(line, colStart, state) {
  const { templateDepths, depths } = state;

  for (let i = colStart; i < line.length; i++) {
    const c = line[i];

    if (state.inQuote === "'" || state.inQuote === '"') {
      if (c === state.inQuote && !isEscapedAt(line, i)) state.inQuote = '';
      continue;
    }

    if (state.inQuote === '`') {
      if (c === '`' && !isEscapedAt(line, i)) {
        state.inQuote = '';
      } else if (c === '$' && line[i + 1] === '{' && !isEscapedAt(line, i)) {
        templateDepths.push(depths.brace);
        state.inQuote = '';
        i++;
        depths.brace++;
      }
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      state.inQuote = c;
      continue;
    }

    if (c === '/' && line[i + 1] === '/') {
      const atTopLevel = depths.paren === 0 && depths.bracket === 0 && depths.brace === 0 && templateDepths.length === 0;
      return atTopLevel ? i : -1;
    }

    if (updateNestingDepths(c, depths, templateDepths)) {
      state.inQuote = '`';
    }

    if ((c === ';' || c === ',') && depths.paren === 0 && depths.bracket === 0 && depths.brace === 0) {
      return i;
    }
  }

  return -1;
}

function findAssignmentEndAcrossLines(lines, startLine, rhsStart) {
  const state = {
    inQuote: '',
    templateDepths: [],
    depths: { paren: 0, bracket: 0, brace: 0 }
  };

  for (let lineIdx = startLine; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const colStart = lineIdx === startLine ? rhsStart : 0;
    const endCol = scanAssignmentEndInLine(line, colStart, state);
    if (endCol !== -1) return { endLine: lineIdx, endCol };

    const { depths } = state;
    const continuesMultiline = state.inQuote === '`' || depths.paren > 0 || depths.bracket > 0 || depths.brace > 0;
    if (!continuesMultiline) {
      return { endLine: lineIdx, endCol: line.length };
    }
  }

  const lastIdx = lines.length - 1;
  return { endLine: lastIdx, endCol: lines[lastIdx].length };
}

function updateNestingDepths(char, depths, templateDepths) {
  if (char === '(') depths.paren++;
  else if (char === ')' && depths.paren > 0) depths.paren--;
  else if (char === '[') depths.bracket++;
  else if (char === ']' && depths.bracket > 0) depths.bracket--;
  else if (char === '{') depths.brace++;
  else if (char === '}') {
    if (depths.brace > 0) depths.brace--;
    if (templateDepths.length > 0 && depths.brace === templateDepths[templateDepths.length - 1]) {
      templateDepths.pop();
      return true;
    }
  }
  return false;
}

function matchWordCallContext(document, position, lineText, wordRegex, callBeforeRegex) {
  const wordRange = document.getWordRangeAtPosition(position, wordRegex);
  if (!wordRange) return null;

  const beforeWord = lineText.slice(0, wordRange.start.character);
  if (!callBeforeRegex.test(beforeWord)) return null;

  return {
    wordRange,
    word: document.getText(wordRange)
  };
}

function stripNestedBraces(body) {
  if (!body) return '';
  let out = '';
  let depth = 0;
  let inQuote = '';

  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (inQuote) {
      if (depth === 0) out += c;
      if (c === inQuote && !isEscapedAt(body, i)) inQuote = '';
      continue;
    }

    if (c === "'" || c === '"' || c === '`') {
      inQuote = c;
      if (depth === 0) out += c;
      continue;
    }

    if (c === '{') {
      if (depth === 0) out += '{}';
      depth++;
    } else if (c === '}') {
      if (depth > 0) depth--;
    } else if (depth === 0) {
      out += c;
    }
  }

  return out;
}

module.exports = {
  stripJsComments,
  stripNestedBraces,
  findMatchingDelimiter,
  findMatchingDelimiterAcrossLines,
  extractCallFromDocument,
  extractSliceAcrossLines,
  splitTopLevelArgs,
  splitConcatenation,
  isStaticStringLiteral,
  isClosedTemplateLiteral,
  isWrappedInCall,
  isSafeHtmlAssignment,
  wrapTemplateInterpolations,
  extractAssignmentDetails,
  extractAssignmentFromDocument,
  matchWordCallContext
};
