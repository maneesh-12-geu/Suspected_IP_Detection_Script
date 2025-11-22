import type { LogAnalysis } from '../App';

// Configuration thresholds
const ERROR_THRESHOLD_PER_IP = 10;
const ERROR_RATE_THRESHOLD = 0.25;
const TOTAL_REQ_THRESHOLD = 20;
const BURST_WINDOW_SECONDS = 60;
const BURST_REQUESTS_THRESHOLD = 30;

// Regex patterns
const IP_RE = /(\d{1,3}(?:\.\d{1,3}){3})/;
const BRACKET_TS_RE = /\[([^\]]+)\]/;
const STATUS_RE = /"\s*(\d{3})\s/;

function parseTimestamp(tsStr: string): Date | null {
  const formats = [
    // Apache/Nginx: 12/Nov/2017:09:35:22 +0000
    /(\d{2})\/(\w{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})/,
    // ISO: 2017-11-12 09:35:22
    /(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/,
  ];

  const months: Record<string, number> = {
    Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
    Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
  };

  // Try Apache/Nginx format
  const apacheMatch = tsStr.match(formats[0]);
  if (apacheMatch) {
    const [, day, month, year, hour, minute, second] = apacheMatch;
    const monthNum = months[month];
    if (monthNum !== undefined) {
      return new Date(parseInt(year), monthNum, parseInt(day), parseInt(hour), parseInt(minute), parseInt(second));
    }
  }

  // Try ISO format
  const isoMatch = tsStr.match(formats[1]);
  if (isoMatch) {
    const [, year, month, day, hour, minute, second] = isoMatch;
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(hour), parseInt(minute), parseInt(second));
  }

  // Fallback: try native Date parsing
  try {
    const d = new Date(tsStr);
    if (!isNaN(d.getTime())) return d;
  } catch (e) {
    // ignore
  }

  return null;
}

function extractStatus(line: string): number | null {
  const m = line.match(STATUS_RE);
  if (m) {
    return parseInt(m[1]);
  }

  // Try CSV: look for 3-digit status code
  const parts = line.split(',');
  for (let i = parts.length - 1; i >= Math.max(0, parts.length - 5); i--) {
    const p = parts[i].trim().replace(/"/g, '');
    if (/^\d{3}$/.test(p)) {
      return parseInt(p);
    }
  }

  return null;
}

function extractTimestamp(line: string): Date | null {
  // Look for bracketed timestamp
  const m = line.match(BRACKET_TS_RE);
  if (m) {
    const dt = parseTimestamp(m[1]);
    if (dt) return dt;
  }

  // Look for ISO-like pattern
  const isoMatch = line.match(/\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}/);
  if (isoMatch) {
    const dt = parseTimestamp(isoMatch[0]);
    if (dt) return dt;
  }

  // Look for dd/Mon/yyyy:HH:MM:SS
  const apacheMatch = line.match(/\d{1,2}\/\w{3}\/\d{4}:\d{2}:\d{2}:\d{2}/);
  if (apacheMatch) {
    const dt = parseTimestamp(apacheMatch[0]);
    if (dt) return dt;
  }

  // Try CSV fields
  const parts = line.split(',');
  for (let i = 0; i < Math.min(3, parts.length); i++) {
    const p = parts[i].trim().replace(/"/g, '');
    if (/\d{2}:\d{2}:\d{2}/.test(p)) {
      const dt = parseTimestamp(p);
      if (dt) return dt;
    }
  }

  return null;
}

function isLoginLine(line: string): boolean {
  const lower = line.toLowerCase();
  return lower.includes('login.php') || lower.includes('/login') || lower.includes('wp-login');
}

export function analyzeLogFile(content: string): LogAnalysis {
  const lines = content.split('\n');

  const hourCount: Record<string, number> = {};
  const hourIPs: Record<string, string[]> = {};
  const ipCount: Record<string, number> = {};
  const ipErrorCount: Record<string, number> = {};
  const ipStatuses: Record<string, number[]> = {};
  const ipTimestamps: Record<string, Date[]> = {};

  // Process each line
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Only process login-related lines
    if (!isLoginLine(trimmed)) continue;

    // Extract IP
    const ipMatch = trimmed.match(/^(\d{1,3}(?:\.\d{1,3}){3})\b/);
    let ip: string | null = null;
    if (ipMatch) {
      ip = ipMatch[1];
    } else {
      const fallbackMatch = trimmed.match(IP_RE);
      if (fallbackMatch) {
        ip = fallbackMatch[1];
      }
    }

    if (!ip) continue;

    // Extract status code
    const status = extractStatus(trimmed);

    // Extract timestamp
    const ts = extractTimestamp(trimmed);

    // Update counters
    if (ts) {
      const hour = ts.getHours().toString().padStart(2, '0');
      hourCount[hour] = (hourCount[hour] || 0) + 1;
      if (!hourIPs[hour]) hourIPs[hour] = [];
      hourIPs[hour].push(ip);

      if (!ipTimestamps[ip]) ipTimestamps[ip] = [];
      ipTimestamps[ip].push(ts);
    } else {
      hourCount['??'] = (hourCount['??'] || 0) + 1;
      if (!hourIPs['??']) hourIPs['??'] = [];
      hourIPs['??'].push(ip);
    }

    ipCount[ip] = (ipCount[ip] || 0) + 1;

    if (status !== null) {
      if (!ipStatuses[ip]) ipStatuses[ip] = [];
      ipStatuses[ip].push(status);

      if (status >= 400 && status < 600) {
        ipErrorCount[ip] = (ipErrorCount[ip] || 0) + 1;
      }
    }
  }

  // Identify suspected IPs
  const suspectedIPs: Record<string, { totalAttempts: number; errors: number; reasons: string[] }> = {};

  // Flag by absolute error count
  for (const [ip, errors] of Object.entries(ipErrorCount)) {
    if (errors >= ERROR_THRESHOLD_PER_IP) {
      if (!suspectedIPs[ip]) {
        suspectedIPs[ip] = {
          totalAttempts: ipCount[ip] || 0,
          errors: errors,
          reasons: [],
        };
      }
      suspectedIPs[ip].reasons.push(`High error count: ${errors}`);
    }
  }

  // Flag by error rate
  for (const [ip, total] of Object.entries(ipCount)) {
    if (total >= TOTAL_REQ_THRESHOLD) {
      const errors = ipErrorCount[ip] || 0;
      const rate = errors / total;
      if (rate >= ERROR_RATE_THRESHOLD) {
        if (!suspectedIPs[ip]) {
          suspectedIPs[ip] = {
            totalAttempts: total,
            errors: errors,
            reasons: [],
          };
        }
        suspectedIPs[ip].reasons.push(`High error rate: ${(rate * 100).toFixed(1)}% (${errors}/${total})`);
      }
    }
  }

  // Flag bursty behavior
  for (const [ip, times] of Object.entries(ipTimestamps)) {
    if (times.length < BURST_REQUESTS_THRESHOLD) continue;

    const sortedTimes = times.sort((a, b) => a.getTime() - b.getTime());
    const queue: Date[] = [];
    let flagged = false;

    for (const t of sortedTimes) {
      queue.push(t);
      while (queue.length > 0 && (t.getTime() - queue[0].getTime()) / 1000 > BURST_WINDOW_SECONDS) {
        queue.shift();
      }
      if (queue.length >= BURST_REQUESTS_THRESHOLD) {
        if (!suspectedIPs[ip]) {
          suspectedIPs[ip] = {
            totalAttempts: ipCount[ip] || 0,
            errors: ipErrorCount[ip] || 0,
            reasons: [],
          };
        }
        suspectedIPs[ip].reasons.push(`Burst attack: ${queue.length} requests in ${BURST_WINDOW_SECONDS}s`);
        flagged = true;
        break;
      }
    }
  }

  // Flag IPs with all errors
  for (const [ip, total] of Object.entries(ipCount)) {
    const errors = ipErrorCount[ip] || 0;
    if (total >= TOTAL_REQ_THRESHOLD && errors === total) {
      if (!suspectedIPs[ip]) {
        suspectedIPs[ip] = {
          totalAttempts: total,
          errors: errors,
          reasons: [],
        };
      }
      suspectedIPs[ip].reasons.push(`All requests failed: ${total}`);
    }
  }

  // Find peak hours
  const maxCount = Math.max(...Object.values(hourCount), 0);
  const peakHours = Object.entries(hourCount)
    .filter(([, count]) => count === maxCount)
    .map(([hour, count]) => ({
      hour,
      count,
      ips: hourIPs[hour] || [],
    }));

  // Get top IPs
  const topIPs = Object.entries(ipCount)
    .map(([ip, attempts]) => ({
      ip,
      attempts,
      errors: ipErrorCount[ip] || 0,
      errorRate: (ipErrorCount[ip] || 0) / attempts,
    }))
    .sort((a, b) => b.attempts - a.attempts)
    .slice(0, 20);

  return {
    hourCount,
    hourIPs,
    ipCount,
    ipErrorCount,
    ipStatuses,
    ipTimestamps,
    suspectedIPs,
    peakHours,
    topIPs,
  };
}
